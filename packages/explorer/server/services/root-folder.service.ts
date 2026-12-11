import type { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';
import ResourceType from '../resourceType.js';

export async function createRootFolder(userId: PrimaryId): Promise<void> {
  await ResourceModel.create({
    name: 'my-files',
    type: ResourceType.Folder,
    path: 'my-files',
    pinned: true,
    parent: null,
    userId,
  });
}

export async function ensureRootFolder(userId: PrimaryId): Promise<boolean> {
  const folder = await ResourceModel.findOne({
    userId,
    name: 'my-files',
    type: ResourceType.Folder,
  });
  if (folder) return false;
  await createRootFolder(userId);
  return true;
}
