import type { PrimaryId } from '@muminbook/server/constants/ids';
import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { isCurrentSessionVersion } from '../services/session.service.js';
import UserModel from '../models/user.model.js';

vi.mock('../models/user.model', () => ({ default: { exists: vi.fn() } }));

const userId: PrimaryId = new Types.ObjectId();

it('accepts a session only when its version matches the user’s current version', async () => {
  vi.mocked(UserModel.exists)
    .mockResolvedValueOnce({ _id: userId })
    .mockResolvedValueOnce(null);

  await expect(isCurrentSessionVersion(userId, 'current')).resolves.toBe(true);
  await expect(isCurrentSessionVersion(userId, 'revoked')).resolves.toBe(false);
  expect(UserModel.exists).toHaveBeenNthCalledWith(1, {
    _id: userId,
    sessionVersion: 'current',
    accountStatus: { $in: ['active', null] },
  });
  expect(UserModel.exists).toHaveBeenNthCalledWith(2, {
    _id: userId,
    sessionVersion: 'revoked',
    accountStatus: { $in: ['active', null] },
  });
});

it('checks legacy sessions against users who have no session version', async () => {
  vi.mocked(UserModel.exists).mockResolvedValueOnce({ _id: userId });
  await expect(isCurrentSessionVersion(userId)).resolves.toBe(true);
  expect(UserModel.exists).toHaveBeenLastCalledWith({
    _id: userId,
    sessionVersion: null,
    accountStatus: { $in: ['active', null] },
  });
});
