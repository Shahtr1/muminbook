import { Types } from 'mongoose';
import { afterEach, expect, it, vi } from 'vitest';
import { INTERNAL_SERVER_ERROR } from '@muminbook/server/constants/http';
import { createSuhuf } from '../services/create-suhuf.service.js';
import SuhufModel from '../models/suhuf.model.js';

afterEach(() => vi.restoreAllMocks());

it('creates a workspace and asks the host to open its window', async () => {
  const userId = new Types.ObjectId();
  const windowId = new Types.ObjectId();
  const suhuf = new SuhufModel({ userId, title: 'Study' });
  const createWorkspace = vi
    .spyOn(SuhufModel, 'create')
    .mockResolvedValue(suhuf);
  const createWindow = vi.fn().mockResolvedValue(windowId);

  await expect(
    createSuhuf({ userId, title: 'Study' }, createWindow)
  ).resolves.toEqual({ suhuf, windowId });
  expect(createWorkspace).toHaveBeenCalledWith({ userId, title: 'Study' });
  expect(createWindow).toHaveBeenCalledWith({ userId, suhufId: suhuf._id });
});

it('removes the new workspace if the host cannot open its window', async () => {
  const userId = new Types.ObjectId();
  const suhuf = new SuhufModel({ userId });
  vi.spyOn(SuhufModel, 'create').mockResolvedValue(suhuf);
  const remove = vi
    .spyOn(SuhufModel, 'findByIdAndDelete')
    .mockResolvedValue(null);
  const createWindow = vi.fn().mockRejectedValue(new Error('Unavailable'));

  await expect(createSuhuf({ userId }, createWindow)).rejects.toMatchObject({
    statusCode: INTERNAL_SERVER_ERROR,
  });
  expect(remove).toHaveBeenCalledWith(suhuf._id);
});
