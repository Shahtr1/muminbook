import type { PrimaryId } from '@muminbook/server/constants/ids';
import { Types } from 'mongoose';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ResourceModel from '../../models/resource.model.js';
import ResourceType from '../../resourceType.js';
import {
  getOverview,
  togglePinResource,
  updateAccessedAt,
} from '../overview.service.js';

vi.mock('../../models/resource.model', () => ({
  default: { find: vi.fn(), findOne: vi.fn() },
}));

const userId: PrimaryId = new Types.ObjectId();
const resourceId = String(new Types.ObjectId());

beforeEach(() => vi.resetAllMocks());
afterEach(() => vi.useRealTimers());

it('keeps My Files first and limits recent access to five unpinned folders for the owner', async () => {
  const root = { path: 'my-files' };
  const pinned = { path: 'my-files/pinned' };
  const recent = { path: 'my-files/recent' };
  const limit = vi.fn(() => ({ lean: vi.fn().mockResolvedValue([recent]) }));
  const sort = vi.fn(() => ({ limit }));
  vi.mocked(ResourceModel.find)
    .mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue([pinned, root]),
    } as never)
    .mockReturnValueOnce({ sort } as never);

  await expect(getOverview(userId)).resolves.toEqual({
    pinned: [root, pinned],
    quickAccess: [recent],
  });
  expect(ResourceModel.find).toHaveBeenNthCalledWith(2, {
    userId,
    type: ResourceType.Folder,
    deleted: false,
    accessedAt: { $exists: true },
    pinned: false,
  });
  expect(sort).toHaveBeenCalledWith({ accessedAt: -1 });
  expect(limit).toHaveBeenCalledWith(5);
});

it.each([true, false])(
  'flips and saves a folder’s pinned state from %s',
  async (pinned) => {
    const folder = { pinned, path: 'my-files/notes', save: vi.fn() };
    vi.mocked(ResourceModel.findOne).mockResolvedValue(folder);
    await expect(togglePinResource(userId, resourceId)).resolves.toMatchObject({
      pinned: !pinned,
    });
    expect(folder.pinned).toBe(!pinned);
    expect(folder.save).toHaveBeenCalledOnce();
  }
);

it('rejects pin changes for My Files', async () => {
  const folder = { pinned: true, path: 'my-files', save: vi.fn() };
  vi.mocked(ResourceModel.findOne).mockResolvedValue(folder);
  await expect(togglePinResource(userId, resourceId)).rejects.toMatchObject({
    statusCode: 400,
  });
  expect(folder.save).not.toHaveBeenCalled();
});

it.each([
  [4, false],
  [6, true],
] as const)(
  'writes a fresh access timestamp after %i minutes only when due',
  async (elapsed, shouldSave) => {
    vi.useFakeTimers();
    const now = new Date('2026-12-10T12:00:00Z');
    vi.setSystemTime(now);
    const accessedAt = new Date(now.getTime() - elapsed * 60_000);
    const folder = { accessedAt, save: vi.fn() };
    vi.mocked(ResourceModel.findOne).mockResolvedValue(folder);

    await updateAccessedAt(userId, resourceId);

    expect(folder.accessedAt).toEqual(shouldSave ? now : accessedAt);
    expect(folder.save).toHaveBeenCalledTimes(shouldSave ? 1 : 0);
  }
);
