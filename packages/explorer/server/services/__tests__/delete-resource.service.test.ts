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
  },
}));

const userId: PrimaryId = new Types.ObjectId();
const resourceId: PrimaryId = new Types.ObjectId();
const childId: PrimaryId = new Types.ObjectId();
const deleteOperation = (_id: PrimaryId) => ({
  deleteOne: { filter: { _id } },
});

beforeEach(() => vi.resetAllMocks());
afterEach(() => vi.useRealTimers());

it('deletes a single owned file without touching other resources', async () => {
  vi.mocked(ResourceModel.findOne).mockResolvedValue({
    _id: resourceId,
    type: ResourceType.File,
    path: 'my-files/note.txt',
  });

  await deleteResource(resourceId, userId);

  expect(ResourceModel.findOne).toHaveBeenCalledWith({
    _id: resourceId,
    userId,
  });
  expect(ResourceModel.deleteOne).toHaveBeenCalledExactlyOnceWith({
    _id: resourceId,
  });
  expect(ResourceModel.bulkWrite).not.toHaveBeenCalled();
});

it('deletes an owned folder and its descendants in one bulk operation', async () => {
  vi.mocked(ResourceModel.findOne).mockResolvedValue({
    _id: resourceId,
    type: ResourceType.Folder,
    path: 'my-files/notes',
  });
  vi.mocked(ResourceModel.find).mockResolvedValue([{ _id: childId }]);

  await deleteResource(resourceId, userId);

  expect(ResourceModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
    deleteOperation(childId),
    deleteOperation(resourceId),
  ]);
  expect(ResourceModel.deleteOne).not.toHaveBeenCalled();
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
    { _id: resourceId },
    { _id: childId },
  ]);
  await permanentlyDeleteTrashedResources(userId);
  expect(ResourceModel.find).toHaveBeenCalledExactlyOnceWith({
    userId,
    deleted: true,
  });
  expect(ResourceModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
    deleteOperation(resourceId),
    deleteOperation(childId),
  ]);
});

it('selects expired trash using the retention cutoff and reports the count', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
  vi.mocked(ResourceModel.find).mockResolvedValue([{ _id: childId }]);

  await expect(permanentlyDeleteTrashedResourcesForJob()).resolves.toBe(1);
  expect(ResourceModel.find).toHaveBeenCalledExactlyOnceWith({
    deleted: true,
    deletedAt: { $lte: new Date('2026-11-10T12:00:00Z') },
  });
  expect(ResourceModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
    deleteOperation(childId),
  ]);
});
