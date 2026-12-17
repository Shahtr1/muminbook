import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import WindowModel from '../models/window.model.js';
import {
  assertWindowSlot,
  withWindowOpening,
} from '../services/window-limit.service.js';

vi.mock('../models/window.model.js', () => ({
  default: { countDocuments: vi.fn() },
}));

it('serializes opening requests for the same account so only one can take the last slot', async () => {
  const owner = new Types.ObjectId();
  const release = Promise.withResolvers<void>();
  let suhufWindows = 3;
  vi.mocked(WindowModel.countDocuments).mockImplementation(
    async () => suhufWindows
  );
  const open = () =>
    withWindowOpening(owner, async () => {
      await assertWindowSlot(owner, true);
      await release.promise;
      suhufWindows++;
    });

  const results = Promise.allSettled([open(), open()]);
  release.resolve();
  expect(await results).toEqual([
    { status: 'fulfilled', value: undefined },
    {
      status: 'rejected',
      reason: expect.objectContaining({ statusCode: 409 }),
    },
  ]);
  expect(suhufWindows).toBe(4);
});
