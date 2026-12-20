import type { PrimaryId } from '@muminbook/server/constants/ids';
import { CONFLICT } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import SuhufModel from '../models/suhuf.model.js';
import { findFileWorkspace } from './file-ownership.service.js';

export type HasSuhufWindow = (
  userId: PrimaryId,
  suhufId: PrimaryId
) => Promise<boolean>;

export async function completeSuhufOpening(
  userId: PrimaryId,
  suhufId: PrimaryId
) {
  const result = await SuhufModel.updateOne(
    { _id: { $eq: suhufId }, userId: { $eq: userId } },
    { $unset: { opening: '' } }
  );
  return Boolean(result.matchedCount);
}

export async function readyFileWorkspace(
  userId: PrimaryId,
  fileId: string,
  hasWindow?: HasSuhufWindow
) {
  const owner = await findFileWorkspace(userId, fileId);
  if (!owner?.opening) return owner;
  if (hasWindow && (await hasWindow(userId, owner._id))) {
    appAssert(
      await completeSuhufOpening(userId, owner._id),
      CONFLICT,
      'The Suhuf was closed while opening. Try again.'
    );
    return owner;
  }
  // Reclaim a failed creation only after its lease expires. The host confirms
  // creation by clearing `opening`, so a delayed callback cannot leave an orphan.
  const cutoff = new Date(Date.now() - 60_000);
  if (hasWindow && owner.createdAt <= cutoff) {
    const removed = await SuhufModel.deleteOne({
      _id: { $eq: owner._id },
      userId: { $eq: userId },
      opening: { $eq: true },
      createdAt: { $lte: cutoff },
    });
    if (removed.deletedCount) return null;
  }
  appAssert(
    false,
    CONFLICT,
    'This file is being opened. Try again in a moment.'
  );
}
