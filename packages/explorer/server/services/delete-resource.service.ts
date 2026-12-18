import type { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel, {
  type ResourceDocument,
} from '../models/resource.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import ResourceType from '../resourceType.js';
import { thirtyDaysAgo } from '@muminbook/core';
import {
  assertNotRootFolder,
  findDescendantsByPath,
} from './common-resource.service.js';

export type OnFilesDeleted = (
  userId: PrimaryId,
  fileIds: string[]
) => Promise<void>;

async function notifyDeletedFiles(
  resources: ResourceDocument[],
  onFilesDeleted: OnFilesDeleted
) {
  const files = resources.filter(({ type }) => type === ResourceType.File);
  if (!files.length) return;
  const byOwner = new Map<string, { userId: PrimaryId; fileIds: string[] }>();
  for (const { _id, userId } of files) {
    const key = String(userId);
    const owner = byOwner.get(key) ?? { userId, fileIds: [] };
    owner.fileIds.push(String(_id));
    byOwner.set(key, owner);
  }
  for (const { userId, fileIds } of byOwner.values()) {
    const remaining = new Set(
      (
        await ResourceModel.distinct('_id', {
          _id: { $in: fileIds },
          userId: { $eq: userId },
        })
      ).map(String)
    );
    const deletedIds = fileIds.filter((id) => !remaining.has(id));
    if (deletedIds.length) await onFilesDeleted(userId, deletedIds);
  }
}

async function deleteResources(
  resources: ResourceDocument[],
  condition: { deleted?: true; deletedAt?: { $lte: Date } },
  onFilesDeleted?: OnFilesDeleted
) {
  if (!resources.length) return 0;
  try {
    const result = await ResourceModel.bulkWrite(
      resources.map(({ _id, userId }) => ({
        deleteOne: { filter: { _id, userId, ...condition } },
      }))
    );
    return result.deletedCount;
  } finally {
    if (onFilesDeleted) await notifyDeletedFiles(resources, onFilesDeleted);
  }
}

export const deleteResource = async (
  resourceId: PrimaryId,
  userId: PrimaryId,
  onFilesDeleted?: OnFilesDeleted
) => {
  const resource = await ResourceModel.findOne({ _id: resourceId, userId });
  appAssert(resource, NOT_FOUND, 'Resource not found');
  assertNotRootFolder(resource);

  if (resource.type === ResourceType.Folder) {
    const descendants = await findDescendantsByPath(resource.path, userId);
    await deleteResources(
      [...descendants, resource],
      resource.deleted ? { deleted: true } : {},
      onFilesDeleted
    );
  } else {
    const result = await ResourceModel.deleteOne({
      _id: resource._id,
      userId,
      ...(resource.deleted && { deleted: true }),
    });
    if (onFilesDeleted && result.deletedCount)
      await onFilesDeleted(userId, [String(resource._id)]);
  }
};

export const permanentlyDeleteTrashedResources = async (
  userId: PrimaryId,
  onFilesDeleted?: OnFilesDeleted
) => {
  const trashed = await ResourceModel.find({ userId, deleted: true });
  await deleteResources(trashed, { deleted: true }, onFilesDeleted);
};

export const permanentlyDeleteTrashedResourcesForJob = async (
  onFilesDeleted?: OnFilesDeleted
): Promise<number> => {
  const condition = {
    deleted: true,
    deletedAt: { $lte: thirtyDaysAgo() },
  } as const;
  const trashed = await ResourceModel.find(condition);
  return deleteResources(trashed, condition, onFilesDeleted);
};
