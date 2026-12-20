import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import SuhufModel from '../models/suhuf.model.js';
import { readyFileWorkspace } from '../services/opening-workspace.service.js';

vi.mock('../models/suhuf.model.js', () => ({
  default: { findOne: vi.fn(), deleteOne: vi.fn(), updateOne: vi.fn() },
}));
const userId = new Types.ObjectId();
const suhufId = new Types.ObjectId();
const hasWindow = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(SuhufModel.findOne).mockResolvedValue({
    _id: suhufId,
    userId,
    opening: true,
    createdAt: new Date(Date.now() - 120_000),
  } as never);
});

it('recovers a completed window after the process stopped before marking it ready', async () => {
  hasWindow.mockResolvedValue(true);
  vi.mocked(SuhufModel.updateOne).mockResolvedValue({
    matchedCount: 1,
  } as never);
  await expect(
    readyFileWorkspace(userId, 'file-1', hasWindow)
  ).resolves.toMatchObject({ _id: suhufId });
  expect(hasWindow).toHaveBeenCalledWith(userId, suhufId);
  expect(SuhufModel.deleteOne).not.toHaveBeenCalled();
});

it('releases an expired creation claim when its window was never created', async () => {
  hasWindow.mockResolvedValue(false);
  vi.mocked(SuhufModel.deleteOne).mockResolvedValue({
    deletedCount: 1,
  } as never);
  await expect(
    readyFileWorkspace(userId, 'file-1', hasWindow)
  ).resolves.toBeNull();
  expect(SuhufModel.deleteOne).toHaveBeenCalledWith(
    expect.objectContaining({
      userId: { $eq: userId },
      _id: { $eq: suhufId },
      opening: { $eq: true },
    })
  );
});

it('does not reclaim another device creation while its lease is still valid', async () => {
  hasWindow.mockResolvedValue(false);
  vi.mocked(SuhufModel.findOne).mockResolvedValue({
    _id: suhufId,
    opening: true,
    createdAt: new Date(),
  } as never);
  await expect(
    readyFileWorkspace(userId, 'file-1', hasWindow)
  ).rejects.toMatchObject({ statusCode: 409 });
  expect(SuhufModel.deleteOne).not.toHaveBeenCalled();
});

it('does not use a claim which disappeared or finished while it was being recovered', async () => {
  hasWindow.mockResolvedValue(true);
  vi.mocked(SuhufModel.updateOne).mockResolvedValue({
    matchedCount: 0,
  } as never);
  await expect(
    readyFileWorkspace(userId, 'file-1', hasWindow)
  ).rejects.toMatchObject({ statusCode: 409 });
  hasWindow.mockResolvedValue(false);
  vi.mocked(SuhufModel.deleteOne).mockResolvedValue({
    deletedCount: 0,
  } as never);
  await expect(
    readyFileWorkspace(userId, 'file-1', hasWindow)
  ).rejects.toMatchObject({ statusCode: 409 });
});

it('does not interpret a failed window lookup as an absent window', async () => {
  const offline = new Error('Database unavailable');
  hasWindow.mockRejectedValue(offline);
  await expect(readyFileWorkspace(userId, 'file-1', hasWindow)).rejects.toBe(
    offline
  );
  expect(SuhufModel.deleteOne).not.toHaveBeenCalled();
});
