import { Types } from 'mongoose';
import { afterEach, expect, it, vi } from 'vitest';
import ResourceModel from '../../models/resource.model.js';
import ResourceType from '../../resourceType.js';
import { ensureRootFolder } from '../root-folder.service.js';

afterEach(() => vi.restoreAllMocks());

it('provisions a pinned root folder for the owner only when it is missing', async () => {
  const userId = new Types.ObjectId();
  const root = new ResourceModel({ userId });
  const find = vi
    .spyOn(ResourceModel, 'findOne')
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(root);
  const create = vi.spyOn(ResourceModel, 'create').mockResolvedValue(root);

  await expect(ensureRootFolder(userId)).resolves.toBe(true);
  await expect(ensureRootFolder(userId)).resolves.toBe(false);
  expect(find).toHaveBeenCalledWith({
    userId,
    name: 'my-files',
    type: ResourceType.Folder,
  });
  expect(create).toHaveBeenCalledExactlyOnceWith({
    userId,
    name: 'my-files',
    path: 'my-files',
    type: ResourceType.Folder,
    pinned: true,
    parent: null,
  });
});
