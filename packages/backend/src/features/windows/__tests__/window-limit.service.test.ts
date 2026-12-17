import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import {
  assertWindowSlot,
  withWindowOpening,
} from '../services/window-limit.service.js';

const { countDocuments } = vi.hoisted(() => ({
  countDocuments: vi.fn<() => Promise<number>>(),
}));

vi.mock('../models/window.model.js', () => ({
  default: { countDocuments },
}));

it('serializes opening requests for the same account so only one can take the last slot', async () => {
  const owner = new Types.ObjectId();
  let release!: () => void;
  const firstOpening = new Promise<void>((resolve) => {
    release = resolve;
  });
  let suhufWindows = 3;
  countDocuments.mockImplementation(async () => suhufWindows);
  const open = () =>
    withWindowOpening(owner, async () => {
      await assertWindowSlot(owner, true);
      await firstOpening;
      suhufWindows++;
    });

  const results = Promise.allSettled([open(), open()]);
  release();
  expect(await results).toEqual([
    { status: 'fulfilled', value: undefined },
    {
      status: 'rejected',
      reason: expect.objectContaining({ statusCode: 409 }),
    },
  ]);
  expect(suhufWindows).toBe(4);
});
