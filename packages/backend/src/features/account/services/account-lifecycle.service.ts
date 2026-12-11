import { randomUUID } from 'node:crypto';
import {
  CONFLICT,
  FORBIDDEN,
  NOT_FOUND,
  UNAUTHORIZED,
} from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import UserModel, { type UserDocument } from '../models/user.model.js';
import UserRoleModel from '../../auth/models/user-role.model.js';
import RoleModel from '../../auth/models/role.model.js';
import RoleType from '../../auth/roleType.js';
import {
  consumeAccountChallenge,
  sendAccountChallenge,
} from './account-challenge.service.js';

export async function ensureRegularAccount(userId: PrimaryId) {
  const admin = await RoleModel.findOne({ type: RoleType.Admin }, { _id: 1 });
  const assignment =
    admin && (await UserRoleModel.exists({ userId, roleId: admin._id }));
  appAssert(!assignment, FORBIDDEN, 'Admin accounts cannot be disabled here');
}

export async function getLifecycleAccount(
  userId: PrimaryId,
  status: 'active' | 'deactivated'
) {
  const user = await UserModel.findById(userId);
  appAssert(
    user && (user.accountStatus ?? 'active') === status,
    UNAUTHORIZED,
    'Sign in again to continue'
  );
  return user;
}

export async function requestLifecycleCode(
  user: UserDocument,
  purpose: 'deactivate-account' | 'delete-account',
  password: string
) {
  await ensureRegularAccount(user._id);
  appAssert(
    user.verified,
    FORBIDDEN,
    'Verify your email before changing your account status'
  );
  appAssert(
    await user.comparePassword(password),
    UNAUTHORIZED,
    'The password is incorrect'
  );
  await sendAccountChallenge({
    userId: user._id,
    sessionVersion: user.sessionVersion,
    purpose,
    address: user.email,
  });
}

export async function deactivateAccount(user: UserDocument, code: string) {
  await ensureRegularAccount(user._id);
  const address = await consumeAccountChallenge({
    userId: user._id,
    sessionVersion: user.sessionVersion,
    purpose: 'deactivate-account',
    code,
  });
  const result = await UserModel.updateOne(
    {
      _id: user._id,
      email: { $eq: address },
      verified: true,
      accountStatus: { $in: ['active', null] },
      sessionVersion: user.sessionVersion ?? null,
    },
    {
      $set: {
        accountStatus: 'deactivated',
        accountStatusChangedAt: new Date(),
        sessionVersion: randomUUID(),
      },
    }
  );
  appAssert(
    result.modifiedCount === 1,
    CONFLICT,
    'The account changed. Sign in and try again'
  );
}

export async function reactivateAccount(user: UserDocument) {
  const result = await UserModel.updateOne(
    {
      _id: user._id,
      accountStatus: 'deactivated',
      sessionVersion: user.sessionVersion ?? null,
    },
    {
      $set: {
        accountStatus: 'active',
        accountStatusChangedAt: new Date(),
        sessionVersion: randomUUID(),
      },
    }
  );
  appAssert(
    result.modifiedCount === 1,
    NOT_FOUND,
    'This account is no longer deactivated'
  );
}
