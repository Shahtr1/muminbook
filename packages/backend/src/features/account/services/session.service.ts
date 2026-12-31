import type { PrimaryId } from '@muminbook/server/constants/ids';
import UserModel from '../models/user.model.js';

export async function isCurrentSessionVersion(
  userId: PrimaryId,
  sessionVersion?: string
) {
  if (!sessionVersion) return false;
  return Boolean(
    await UserModel.exists({
      _id: userId,
      sessionVersion,
      accountStatus: { $in: ['active', null] },
    })
  );
}
