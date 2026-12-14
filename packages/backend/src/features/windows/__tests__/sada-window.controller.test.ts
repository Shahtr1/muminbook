import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { getUserId } from '../../../utils/getUserId.js';
import {
  getSadaWindowHandler,
  saveSadaWindowHandler,
} from '../controllers/sada-window.controller.js';
import { defaultSadaWindow } from '../schemas/sada-window.schema.js';
import {
  getSadaWindow,
  saveSadaWindow,
} from '../services/sada-window.service.js';

vi.mock('../../../utils/getUserId.js');
vi.mock('../services/sada-window.service.js');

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

it('returns private Sada settings for the authenticated account', async () => {
  const { res, next } = session();
  vi.mocked(getSadaWindow).mockResolvedValue(defaultSadaWindow);
  await getSadaWindowHandler({} as Request, res, next);
  expect(getSadaWindow).toHaveBeenCalledWith(owner);
  expect(res.set).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith(defaultSadaWindow);
  expect(next).not.toHaveBeenCalled();
});

it('persists validated settings and rejects settings supplied for another account', async () => {
  const { res, next } = session();
  vi.mocked(saveSadaWindow).mockResolvedValue({
    ...defaultSadaWindow,
    open: true,
  });
  await saveSadaWindowHandler({ body: { open: true } } as Request, res, next);
  expect(saveSadaWindow).toHaveBeenCalledWith(owner, { open: true });
  expect(res.json).toHaveBeenCalledWith({ ...defaultSadaWindow, open: true });
  await saveSadaWindowHandler(
    { body: { open: true, userId: new Types.ObjectId() } } as Request,
    res,
    next
  );
  expect(saveSadaWindow).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'ZodError' })
  );
});
