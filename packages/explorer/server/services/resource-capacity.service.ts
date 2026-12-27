import { mongo } from 'mongoose';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { CONFLICT, CONTENT_TOO_LARGE } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import ResourceModel from '../models/resource.model.js';

const maximumItems = 3_000;
const maximumBytes = 64 * 1024 * 1024;

type StoredContent = { documentContent?: unknown; citationTargets?: unknown };
export type CheckResourceCapacity = (
  newItems: number,
  extraBytes: number
) => Promise<void>;

export function resourceContentBytes({
  documentContent,
  citationTargets,
}: StoredContent) {
  return mongo.BSON.calculateObjectSize({
    ...(documentContent !== undefined && { documentContent }),
    ...(citationTargets !== undefined && { citationTargets }),
  });
}

export function checkResourceCapacity(owner: PrimaryId): CheckResourceCapacity {
  return async (newItems, extraBytes) => {
    if (newItems <= 0 && extraBytes <= 0) return;
    const [usage] = await ResourceModel.aggregate<{
      items: number;
      bytes: number;
    }>([
      { $match: { userId: { $eq: owner } } },
      { $project: { _id: 0, documentContent: 1, citationTargets: 1 } },
      {
        $group: {
          _id: null,
          items: { $sum: 1 },
          bytes: { $sum: { $bsonSize: '$$ROOT' } },
        },
      },
    ]);
    appAssert(
      newItems <= 0 || (usage?.items ?? 0) + newItems <= maximumItems,
      CONFLICT,
      'Explorer is limited to 3,000 items per account, including Trash. Permanently delete items to free space.'
    );
    appAssert(
      extraBytes <= 0 || (usage?.bytes ?? 0) + extraBytes <= maximumBytes,
      CONTENT_TOO_LARGE,
      'Explorer document storage is full. Shorten a document or permanently delete items to free space.'
    );
  };
}
