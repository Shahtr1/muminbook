import { randomUUID } from 'node:crypto';
import {
  CONFLICT,
  FORBIDDEN,
  UNAUTHORIZED,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import { mongo } from 'mongoose';
import { sendMail } from '../../../utils/sendMail.js';
import { accountNoticeTemplate } from '../../auth/emailTemplates.js';
import {
  signEmailRecoveryToken,
  verifyEmailRecoveryToken,
} from '../../auth/jwt.js';
import VerificationCodeModel from '../../auth/models/verification-code.model.js';
import UserModel, { type UserDocument } from '../models/user.model.js';
import SessionModel from '../models/session.model.js';
import {
  consumeAccountChallenge,
  sendAccountChallenge,
} from './account-challenge.service.js';

export async function requestBackupEmail(
  user: UserDocument,
  address: string,
  password: string
) {
  appAssert(user.verified, FORBIDDEN, 'Verify your primary email first');
  appAssert(
    await user.comparePassword(password),
    UNAUTHORIZED,
    'The password is incorrect'
  );
  appAssert(
    address.toLowerCase() !== user.email.toLowerCase(),
    CONFLICT,
    'Use a different email address for recovery'
  );
  await sendAccountChallenge({
    userId: user._id,
    sessionVersion: user.sessionVersion,
    purpose: 'verify-backup-email',
    address,
  });
}

export async function verifyBackupEmail(user: UserDocument, code: string) {
  const address = await consumeAccountChallenge({
    userId: user._id,
    sessionVersion: user.sessionVersion,
    purpose: 'verify-backup-email',
    code,
  });
  const changed = await UserModel.updateOne(
    {
      _id: user._id,
      email: { $eq: user.email },
      verified: true,
      accountStatus: { $in: ['active', null] },
      sessionVersion: user.sessionVersion ?? null,
    },
    { $set: { backupEmail: address } }
  );
  appAssert(
    changed.matchedCount === 1,
    CONFLICT,
    'The account changed. Please try again'
  );
  await notifyEmail(user.email, 'Your Muminbook backup email was updated');
}

function recoveryAccount(email: string) {
  return UserModel.findOne({
    email: { $eq: email },
    verified: true,
    accountStatus: { $in: ['active', 'deactivated', null] },
    backupEmail: { $type: 'string' },
  });
}

export async function startEmailRecovery(email: string) {
  try {
    const user = await recoveryAccount(email);
    if (user?.backupEmail)
      await sendAccountChallenge({
        userId: user._id,
        sessionVersion: user.sessionVersion,
        purpose: 'recover-account',
        address: user.backupEmail,
      });
  } catch {
    // The public response stays the same for missing accounts and disabled recovery.
  }
}

export async function confirmBackupForRecovery(email: string, code: string) {
  const user = await recoveryAccount(email);
  appAssert(user?.backupEmail, UNAUTHORIZED, 'This code is invalid or expired');
  const address = await consumeAccountChallenge({
    userId: user._id,
    sessionVersion: user.sessionVersion,
    purpose: 'recover-account',
    code,
  });
  appAssert(
    address === user.backupEmail,
    UNAUTHORIZED,
    'This code is invalid or expired'
  );
  return signEmailRecoveryToken({
    userId: user._id,
    sessionVersion: user.sessionVersion,
    backupEmail: address,
    nonce: randomUUID(),
  });
}

async function getRecoveryAccount(token: string) {
  const ticket = verifyEmailRecoveryToken(token);
  appAssert(ticket, UNAUTHORIZED, 'Start email recovery again to continue');
  const user = await UserModel.findOne({
    _id: ticket.userId,
    backupEmail: { $eq: ticket.backupEmail },
    sessionVersion: ticket.sessionVersion ?? null,
    accountStatus: { $in: ['active', 'deactivated', null] },
  });
  appAssert(user, UNAUTHORIZED, 'Start email recovery again to continue');
  return { user, ticket };
}

export async function requestNewPrimaryEmail(token: string, address: string) {
  const { user, ticket } = await getRecoveryAccount(token);
  appAssert(
    address.toLowerCase() !== user.email.toLowerCase(),
    CONFLICT,
    'Enter a new primary email address'
  );
  appAssert(
    !(await UserModel.exists({ email: { $eq: address } })),
    CONFLICT,
    'That email address is already in use'
  );
  await sendAccountChallenge({
    userId: user._id,
    sessionVersion: ticket.nonce,
    purpose: 'verify-new-email',
    address,
  });
}

export async function replacePrimaryEmail(token: string, code: string) {
  const { user, ticket } = await getRecoveryAccount(token);
  const address = await consumeAccountChallenge({
    userId: user._id,
    sessionVersion: ticket.nonce,
    purpose: 'verify-new-email',
    code,
  });
  const newVersion = randomUUID();
  const changedAt = new Date();
  try {
    const changed = await UserModel.updateOne(
      {
        _id: user._id,
        backupEmail: { $eq: ticket.backupEmail },
        sessionVersion: ticket.sessionVersion ?? null,
        accountStatus: { $in: ['active', 'deactivated', null] },
      },
      {
        $set: { email: address, verified: true, sessionVersion: newVersion },
        ...(address === ticket.backupEmail
          ? { $unset: { backupEmail: 1 } }
          : {}),
      }
    );
    appAssert(
      changed.modifiedCount === 1,
      CONFLICT,
      'The account changed. Start recovery again'
    );
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      appAssert(false, CONFLICT, 'That email address is already in use');
    }
    throw error;
  }
  await Promise.allSettled([
    SessionModel.deleteMany({
      userId: user._id,
      sessionVersion: user.sessionVersion ?? null,
    }),
    VerificationCodeModel.deleteMany({
      userId: user._id,
      createdAt: { $lte: changedAt },
    }),
    notifyEmail(user.email, 'Your Muminbook primary email was changed'),
  ]);
}

async function notifyEmail(to: string, subject: string) {
  try {
    const { data } = await sendMail({
      to,
      ...accountNoticeTemplate(subject, [
        'The primary email address for your Muminbook account has been updated.',
      ]),
    });
    if (data?.id) return;
  } catch {
    // The verified email change is already committed.
  }
  console.error('An account email change notification could not be sent');
}
