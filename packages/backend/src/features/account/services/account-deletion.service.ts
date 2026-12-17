import { randomUUID } from 'node:crypto';
import { CONFLICT } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { deleteOwnedExplorerData } from '@muminbook/explorer-server';
import { deleteOwnedSuhufData } from '@muminbook/suhuf-server';
import UserModel, { type UserDocument } from '../models/user.model.js';
import SessionModel from '../models/session.model.js';
import AccountChallengeModel from '../models/account-challenge.model.js';
import UserRoleModel from '../../auth/models/user-role.model.js';
import VerificationCodeModel from '../../auth/models/verification-code.model.js';
import WindowModel from '../../windows/models/window.model.js';
import { AppUsage } from '../../windows/models/app-usage.model.js';
import { deleteAdminAuditForUser } from '@muminbook/admin-server';
import AccountInvitationModel from '../../auth/models/account-invitation.model.js';
import { consumeAccountChallenge } from './account-challenge.service.js';
import { ensureRegularAccount } from './account-lifecycle.service.js';

const cleanupIntervalMs = 60_000;

export async function requestAccountDeletion(
  user: UserDocument,
  code?: string
) {
  await ensureRegularAccount(user._id);
  const email =
    code === undefined
      ? user.email
      : await consumeAccountChallenge({
          userId: user._id,
          sessionVersion: user.sessionVersion,
          purpose: 'delete-account',
          code,
        });
  const updated = await UserModel.updateOne(
    {
      _id: user._id,
      email: { $eq: email },
      accountStatus: user.accountStatus ?? null,
      sessionVersion: user.sessionVersion ?? null,
    },
    {
      $set: { accountStatus: 'deleting', sessionVersion: randomUUID() },
      $currentDate: { deletionRequestedAt: true, accountStatusChangedAt: true },
    }
  );
  appAssert(
    updated.modifiedCount === 1,
    CONFLICT,
    'The account changed. Please try again'
  );
}

export async function purgeAccountData(userId: PrimaryId) {
  const account = await UserModel.findOne(
    { _id: userId, accountStatus: 'deleting' },
    { email: 1, _id: 1 }
  );
  if (!account) return;

  // Explorer stores externally hosted links. Family Tree is a shared catalog.
  // Each owner-scoped delete is safe to repeat if cleanup is interrupted.
  await Promise.all([
    deleteOwnedExplorerData(userId),
    deleteOwnedSuhufData(userId),
    WindowModel.deleteMany({ userId: { $eq: userId } }),
    AppUsage.deleteMany({ userId: { $eq: userId } }),
    SessionModel.deleteMany({ userId: { $eq: userId } }),
    UserRoleModel.deleteMany({ userId: { $eq: userId } }),
    VerificationCodeModel.deleteMany({ userId: { $eq: userId } }),
    AccountChallengeModel.deleteMany({ userId: { $eq: userId } }),
    AccountInvitationModel.deleteMany({
      $or: [
        { userId: { $eq: userId } },
        { email: { $eq: account.email.toLowerCase() } },
      ],
    }),
    deleteAdminAuditForUser(userId),
  ]);
  await UserModel.deleteOne({ _id: userId, accountStatus: 'deleting' });
}

export function startAccountDeletionCleanup() {
  async function processPending() {
    try {
      const users = await UserModel.find(
        {
          accountStatus: 'deleting',
          deletionRequestedAt: {
            $lte: new Date(Date.now() - cleanupIntervalMs),
          },
        },
        { _id: 1 }
      )
        .sort({ deletionRequestedAt: 1 })
        .limit(10)
        .lean();
      for (const user of users) {
        try {
          await purgeAccountData(user._id);
        } catch {
          console.error(
            'An account deletion could not complete; cleanup will retry'
          );
        }
      }
    } catch {
      console.error('Pending account deletions could not be loaded');
    } finally {
      setTimeout(processPending, cleanupIntervalMs).unref();
    }
  }
  void processPending();
}
