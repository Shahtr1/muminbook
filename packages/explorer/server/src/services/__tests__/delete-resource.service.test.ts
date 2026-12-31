import type { PrimaryId } from '@muminbook/server/constants/ids';
import { Types } from 'mongoose';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ResourceModel from '../../models/resource.model.js';
import ResourceType from '../../resourceType.js';
import {
  deleteResource,
  permanentlyDeleteTrashedResources,
  permanentlyDeleteTrashedResourcesForJob,
} from '../delete-resource.service.js';

vi.mock('../../models/resource.model', () => ({
  default: {
    find: vi.fn(),
    findOne: vi.fn(),
    deleteOne: vi.fn(),
    bulkWrite: vi.fn(),
    distinct: vi.fn(),
  },
}));

const userId: PrimaryId = new Types.ObjectId();
const resourceId: PrimaryId = new Types.ObjectId();
const childId: PrimaryId = new Types.ObjectId();
const deleteOperation = (_id: PrimaryId, condition = {}) => ({
  deleteOne: { filter: { _id, userId, ...condition } },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(ResourceModel.bulkWrite).mockResolvedValue({
    deletedCount: 1,
  } as never);
  vi.mocked(ResourceModel.deleteOne).mockResolvedValue({
    deletedCount: 1,
  } as never);
});
afterEach(() => vi.useRealTimers());

it('deletes a single owned file without touching other resources', async () => {
  vi.mocked(ResourceModel.findOne).mockResolvedValue({
    _id: resourceId,
    userId,
    type: ResourceType.File,
    path: 'my-files/note.txt',
  });

  const onFilesDeleted = vi.fn();
  await deleteResource(resourceId, userId, onFilesDeleted);

  expect(ResourceModel.findOne).toHaveBeenCalledWith({
    _id: resourceId,
    userId,
  });
  expect(ResourceModel.deleteOne).toHaveBeenCalledExactlyOnceWith({
    _id: resourceId,
    userId,
  });
  expect(ResourceModel.bulkWrite).not.toHaveBeenCalled();
  expect(onFilesDeleted).toHaveBeenCalledExactlyOnceWith(userId, [
    String(resourceId),
  ]);
});

it('deletes an owned folder and its descendants in one bulk operation', async () => {
  vi.mocked(ResourceModel.findOne).mockResolvedValue({
    _id: resourceId,
    userId,
    type: ResourceType.Folder,
    path: 'my-files/notes',
  });
  vi.mocked(ResourceModel.find).mockResolvedValue([
    { _id: childId, userId, type: ResourceType.File },
  ]);
  vi.mocked(ResourceModel.distinct).mockResolvedValue([] as never);
  const onFilesDeleted = vi.fn();

  await deleteResource(resourceId, userId, onFilesDeleted);

  expect(ResourceModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
    deleteOperation(childId),
    deleteOperation(resourceId),
  ]);
  expect(ResourceModel.deleteOne).not.toHaveBeenCalled();
  expect(onFilesDeleted).toHaveBeenCalledExactlyOnceWith(userId, [
    String(childId),
  ]);
});

it.each([
  { resource: null, statusCode: 404 },
  {
    resource: { _id: resourceId, type: ResourceType.Folder, path: 'my-files' },
    statusCode: 400,
  },
])(
  'protects absent resources and the root folder ($statusCode)',
  async ({ resource, statusCode }) => {
    vi.mocked(ResourceModel.findOne).mockResolvedValue(resource);
    await expect(deleteResource(resourceId, userId)).rejects.toMatchObject({
      statusCode,
    });
    expect(ResourceModel.deleteOne).not.toHaveBeenCalled();
    expect(ResourceModel.bulkWrite).not.toHaveBeenCalled();
  }
);

it('empties only the requesting user’s trash', async () => {
  vi.mocked(ResourceModel.find).mockResolvedValue([
    { _id: resourceId, userId },
    { _id: childId, userId },
  ]);
  await permanentlyDeleteTrashedResources(userId);
  expect(ResourceModel.find).toHaveBeenCalledExactlyOnceWith({
    userId,
    deleted: true,
  });
  expect(ResourceModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
    deleteOperation(resourceId, { deleted: true }),
    deleteOperation(childId, { deleted: true }),
  ]);
});

it('reports only permanently deleted files when a restore races with emptying Trash', async () => {
  vi.mocked(ResourceModel.find).mockResolvedValue([
    { _id: resourceId, userId, type: ResourceType.File },
    { _id: childId, userId, type: ResourceType.File },
  ]);
  vi.mocked(ResourceModel.distinct).mockResolvedValue([childId] as never);
  const onFilesDeleted = vi.fn();

  await permanentlyDeleteTrashedResources(userId, onFilesDeleted);

  expect(onFilesDeleted).toHaveBeenCalledExactlyOnceWith(userId, [
    String(resourceId),
  ]);
});

it('selects expired trash using the retention cutoff and reports the count', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
  vi.mocked(ResourceModel.find).mockResolvedValue([
    { _id: childId, userId, type: ResourceType.File },
  ]);
  vi.mocked(ResourceModel.distinct).mockResolvedValue([] as never);
  const onFilesDeleted = vi.fn();

  await expect(
    permanentlyDeleteTrashedResourcesForJob(onFilesDeleted)
  ).resolves.toBe(1);
  expect(ResourceModel.find).toHaveBeenCalledExactlyOnceWith({
    deleted: true,
    deletedAt: { $lte: new Date('2026-11-10T12:00:00Z') },
  });
  expect(ResourceModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
    deleteOperation(childId, {
      deleted: true,
      deletedAt: { $lte: new Date('2026-11-10T12:00:00Z') },
    }),
  ]);
  expect(onFilesDeleted).toHaveBeenCalledExactlyOnceWith(userId, [
    String(childId),
  ]);
});
