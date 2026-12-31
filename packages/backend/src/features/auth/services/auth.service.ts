import { randomUUID } from 'node:crypto';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { isCurrentSessionVersion } from '../../account/services/session.service.js';
import UserModel from '../../account/models/user.model.js';
import GenderType from '../../account/genderType.js';
import SessionModel from '../../account/models/session.model.js';
import appAssert from '@muminbook/server/utils/appAssert';

import {
  CONFLICT,
  FORBIDDEN,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  UNAUTHORIZED,
} from '@muminbook/server/constants/http';

import {
  RefreshTokenPayload,
  refreshTokenSignOptions,
  signToken,
  signDeactivatedToken,
  verifyToken,
} from '../jwt.js';

import { sendMail } from '../../../utils/sendMail.js';

import {
  getVerifyEmailTemplate,
  passwordChangedTemplate,
} from '../emailTemplates.js';

import { APP_ORIGIN } from '../../../constants/env.js';
import { hashValue } from '../bcrypt.js';

import RoleModel, { RoleDocument } from '../models/role.model.js';
import RoleType from '../roleType.js';
import UserRoleModel from '../models/user-role.model.js';
import VerificationCodeModel from '../models/verification-code.model.js';
import {
  consumeVerificationToken,
  issueVerificationToken,
} from '../verification-token.js';
import VerificationCodeType from '../verificationCodeType.js';
import { sendAccountEmail } from './account-email.service.js';
import {
  acceptSignupInvitation,
  getSignupInvitation,
} from './account-invitation.service.js';
import { createRootFolder } from '@muminbook/explorer-server';
import { ONE_DAY_MS, oneYearFromNow, thirtyDaysFromNow } from '@muminbook/core';

export type CreateAccountParams = {
  firstname: string;
  lastname: string;
  dateOfBirth: Date;
  gender: GenderType;
  email: string;
  password: string;
  userAgent?: string;
  invitationCode?: string;
};

async function recordSuccessfulSignIn(userId: PrimaryId) {
  await UserModel.updateOne(
    { _id: userId },
    { $max: { lastSignInAt: new Date() } }
  );
}

export const createAccount = async (data: CreateAccountParams) => {
  const email = data.invitationCode ? data.email.toLowerCase() : data.email;
  const existingUser = await UserModel.exists({ email: { $eq: email } });

  appAssert(!existingUser, CONFLICT, 'Email already in use');
  const invitation = data.invitationCode
    ? await getSignupInvitation(email, data.invitationCode)
    : undefined;

  const sessionVersion = randomUUID();
  const user = await UserModel.create({
    sessionVersion,
    accountStatus: 'active',
    accountStatusChangedAt: new Date(),
    firstname: data.firstname,
    lastname: data.lastname,
    dateOfBirth: data.dateOfBirth,
    gender: data.gender,
    email,
    password: data.password,
    ...(invitation ? { verified: true } : {}),
  });

  let userRole = await RoleModel.findOne({ type: RoleType.User });
  if (!userRole) {
    userRole = await RoleModel.create({
      type: RoleType.User,
      description: 'This is the role assigned to user',
    });
  }

  const userId = user._id;

  await UserRoleModel.create({
    userId,
    roleId: userRole._id,
  });

  await createRootFolder(userId);

  if (invitation) {
    await acceptSignupInvitation(invitation._id, userId);
  } else {
    const verificationToken = await issueVerificationToken(
      userId,
      VerificationCodeType.EmailVerification,
      oneYearFromNow()
    );
    const url = `${APP_ORIGIN}/email/verify/${verificationToken}`;
    const { error } = await sendMail({
      to: user.email,
      ...getVerifyEmailTemplate(url),
    });
    if (error)
      console.error('Registration verification email could not be sent');
  }

  const session = await SessionModel.create({
    userId: userId,
    userAgent: data.userAgent,
    sessionVersion,
  });

  const refreshToken = signToken(
    { sessionId: session._id },
    refreshTokenSignOptions
  );

  const accessToken = signToken({
    userId: userId,
    role: RoleType.User,
    sessionId: session._id,
  });

  await recordSuccessfulSignIn(userId);

  return { user: user.omitPassword(), accessToken, refreshToken };
};

export type LoginParams = {
  email: string;
  password: string;
  userAgent?: string;
};

async function getSessionRole(userId: PrimaryId): Promise<RoleType> {
  const assignments = await UserRoleModel.find({ userId }).populate<{
    roleId: RoleDocument | null;
  }>('roleId');
  const roles = assignments.map(({ roleId }) => roleId?.type);
  if (roles.includes(RoleType.Admin)) return RoleType.Admin;

  appAssert(
    roles.includes(RoleType.User),
    NOT_FOUND,
    'User is not mapped to a role or role not found'
  );
  return RoleType.User;
}

export const loginUser = async ({
  email,
  password,
  userAgent,
}: LoginParams) => {
  const user = await UserModel.findOne({ email: { $eq: email } });
  appAssert(user, UNAUTHORIZED, 'Invalid email or password');

  const isValid = await user.comparePassword(password);
  appAssert(isValid, UNAUTHORIZED, 'Invalid email or password');

  const userId = user._id;
  if (user.accountStatus === 'deactivated') {
    return {
      deactivatedToken: signDeactivatedToken({
        userId,
        sessionVersion: user.sessionVersion,
      }),
    };
  }
  appAssert(
    user.accountStatus !== 'suspended',
    FORBIDDEN,
    'This account is suspended. Check your email for details'
  );
  appAssert(
    user.accountStatus !== 'deleting',
    FORBIDDEN,
    'This account is being deleted'
  );
  const role = await getSessionRole(userId);
  let sessionVersion = user.sessionVersion;
  if (!sessionVersion) {
    const activeAccount = {
      _id: userId,
      password: { $eq: user.password },
      accountStatus: { $in: ['active', null] as const },
    };
    const initialized = await UserModel.findOneAndUpdate(
      { ...activeAccount, sessionVersion: { $eq: null } },
      { $set: { sessionVersion: randomUUID() } },
      { returnDocument: 'after' }
    );
    sessionVersion = (initialized ?? (await UserModel.findOne(activeAccount)))
      ?.sessionVersion;
    appAssert(
      sessionVersion,
      UNAUTHORIZED,
      'The account changed. Sign in and try again'
    );
  }
  const session = await SessionModel.create({
    userId,
    userAgent,
    sessionVersion,
  });

  const sessionInfo: RefreshTokenPayload = {
    sessionId: session._id,
  };

  const refreshToken = signToken(sessionInfo, refreshTokenSignOptions);

  const accessToken = signToken({
    userId: user._id,
    role,
    ...sessionInfo,
  });

  await recordSuccessfulSignIn(userId);

  return { user: user.omitPassword(), accessToken, refreshToken };
};

export const refreshUserAccessToken = async (refreshToken: string) => {
  const { payload } = verifyToken<RefreshTokenPayload>(refreshToken, {
    secret: refreshTokenSignOptions.secret,
  });
  appAssert(payload, UNAUTHORIZED, 'Invalid refresh token');

  const session = await SessionModel.findById(payload.sessionId);
  const now = Date.now();
  appAssert(
    session &&
      session.expiresAt.getTime() > now &&
      (await isCurrentSessionVersion(session.userId, session.sessionVersion)),
    UNAUTHORIZED,
    'Session expired'
  );
  const { userId } = session;
  const role = await getSessionRole(userId);

  // refresh session if it expires in the next 24 hours
  const sessionNeedsRefresh = session.expiresAt.getTime() - now <= ONE_DAY_MS;
  if (sessionNeedsRefresh) {
    session.expiresAt = thirtyDaysFromNow();
    await session.save();
  }

  const newRefreshToken = sessionNeedsRefresh
    ? signToken({ sessionId: session._id }, refreshTokenSignOptions)
    : undefined;

  const accessToken = signToken({
    userId,
    role,
    sessionId: session._id,
  });

  return { accessToken, newRefreshToken };
};

async function requestAccountEmail(
  email: string,
  type:
    VerificationCodeType.EmailVerification | VerificationCodeType.PasswordReset
) {
  try {
    const user = await UserModel.findOne({ email: { $eq: email } });
    if (
      user &&
      (type === VerificationCodeType.PasswordReset || !user.verified)
    ) {
      return await sendAccountEmail(user, type);
    }
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    console.log('Account email could not be sent');
  }
  return {};
}

export const sendVerifyEmailLink = async (email: string) => {
  await requestAccountEmail(email, VerificationCodeType.EmailVerification);
};

export const verifyEmail = async (code: string) => {
  const validCode = await consumeVerificationToken(
    code,
    VerificationCodeType.EmailVerification
  );

  appAssert(validCode, NOT_FOUND, 'Invalid or expired verification code');

  const updatedUser = await UserModel.findByIdAndUpdate(
    validCode.userId,
    { verified: true },
    { returnDocument: 'after' }
  );

  appAssert(updatedUser, INTERNAL_SERVER_ERROR, 'Failed to verify email');

  return {
    user: updatedUser.omitPassword(),
  };
};

export const sendPasswordResetEmail = (email: string) =>
  requestAccountEmail(email, VerificationCodeType.PasswordReset);

type ResetPasswordParams = {
  password: string;
  verificationCode: string;
};

export const resetPassword = async ({
  password,
  verificationCode,
}: ResetPasswordParams) => {
  const validCode = await consumeVerificationToken(
    verificationCode,
    VerificationCodeType.PasswordReset
  );

  appAssert(validCode, NOT_FOUND, 'Invalid or expired verification code');

  // Changing the session version also invalidates other reset links issued
  // against the same credentials, including concurrently submitted links.
  const previousUser = await UserModel.findOneAndUpdate(
    { _id: validCode.userId, sessionVersion: validCode.sessionVersion ?? null },
    { password: await hashValue(password), sessionVersion: randomUUID() },
    { returnDocument: 'before' }
  );

  appAssert(previousUser, NOT_FOUND, 'Invalid or expired verification code');

  const priorCredentials = {
    userId: previousUser._id,
    sessionVersion: previousUser.sessionVersion ?? null,
  };
  const results = await Promise.allSettled([
    SessionModel.deleteMany(priorCredentials),
    VerificationCodeModel.deleteMany({
      ...priorCredentials,
      type: VerificationCodeType.PasswordReset,
    }),
    sendMail({ to: previousUser.email, ...passwordChangedTemplate }).then(
      ({ error }) => {
        if (error) throw new Error('Password change email could not be sent');
      }
    ),
  ]);
  if (results.some((result) => result.status === 'rejected')) {
    console.error(
      'Password reset completed with a cleanup or notification failure'
    );
  }

  return {
    user: previousUser.omitPassword(),
  };
};
