import type { PrimaryId } from '@muminbook/server/constants/ids';
import SuhufModel from '../models/suhuf.model.js';

export function listOwnedSuhufData(
  userId: PrimaryId
): AsyncIterable<unknown> & { close(): Promise<void> } {
  return SuhufModel.find({ userId: { $eq: userId } }, { userId: 0, __v: 0 })
    .lean()
    .cursor();
}

export async function deleteOwnedSuhufData(userId: PrimaryId): Promise<void> {
  await SuhufModel.deleteMany({ userId: { $eq: userId } });
}
