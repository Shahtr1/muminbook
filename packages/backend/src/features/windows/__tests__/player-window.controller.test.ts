import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { getUserId } from '../../../utils/getUserId.js';
import {
  getPlayerWindowHandler,
  savePlayerWindowHandler,
} from '../controllers/player-window.controller.js';
import { defaultPlayerWindow } from '../schemas/player-window.schema.js';
import {
  getPlayerWindow,
  savePlayerWindow,
} from '../services/player-window.service.js';

vi.mock('../../../utils/getUserId.js');
vi.mock('../services/player-window.service.js');

const owner = new Types.ObjectId();

function session() {
  vi.clearAllMocks();
  vi.mocked(getUserId).mockResolvedValue(owner);
  const res = {
    set: vi.fn().mockReturnThis(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  const next = vi.fn<(error?: unknown) => void>() satisfies NextFunction;
  return { res: res as unknown as Response, next };
}

it('returns private Player settings for the authenticated account', async () => {
  const { res, next } = session();
  vi.mocked(getPlayerWindow).mockResolvedValue(defaultPlayerWindow);
  await getPlayerWindowHandler({} as Request, res, next);
  expect(getPlayerWindow).toHaveBeenCalledWith(owner);
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith(defaultPlayerWindow);
  expect(next).not.toHaveBeenCalled();
});

it('persists validated settings and rejects settings supplied for another account', async () => {
  const { res, next } = session();
  vi.mocked(savePlayerWindow).mockResolvedValue({
    ...defaultPlayerWindow,
    open: true,
  });
  await savePlayerWindowHandler({ body: { open: true } } as Request, res, next);
  expect(savePlayerWindow).toHaveBeenCalledWith(owner, { open: true });
  expect(res.json).toHaveBeenCalledWith({ ...defaultPlayerWindow, open: true });
  await savePlayerWindowHandler(
    { body: { open: true, userId: new Types.ObjectId() } } as Request,
    res,
    next
  );
  expect(savePlayerWindow).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'ZodError' })
  );
});
