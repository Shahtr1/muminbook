import type { PrimaryId } from '@muminbook/server/constants/ids';
import UserModel from '../models/user.model.js';

export async function isCurrentSessionVersion(
  userId: PrimaryId,
  sessionVersion?: string
) {
  return Boolean(
    await UserModel.exists({
      _id: userId,
      sessionVersion: sessionVersion ?? null,
      accountStatus: { $in: ['active', null] },
    })
  );
}
