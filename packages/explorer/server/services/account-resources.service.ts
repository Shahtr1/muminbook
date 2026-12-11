import type { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';

export function listOwnedExplorerData(
  userId: PrimaryId
): AsyncIterable<unknown> & { close(): Promise<void> } {
  return ResourceModel.find({ userId: { $eq: userId } }, { userId: 0, __v: 0 })
    .lean()
    .cursor();
}

export async function deleteOwnedExplorerData(
  userId: PrimaryId
): Promise<void> {
  await ResourceModel.deleteMany({ userId: { $eq: userId } });
}
