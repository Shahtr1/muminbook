import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import UserModel from '../../account/models/user.model.js';
import {
  defaultPlayerWindow,
  playerWindowPatchSchema,
} from '../schemas/player-window.schema.js';
import {
  getPlayerWindow,
  savePlayerWindow,
} from '../services/player-window.service.js';

vi.mock('../../account/models/user.model.js', () => ({
  default: { findOne: vi.fn(), findOneAndUpdate: vi.fn() },
}));

const owner = new Types.ObjectId();
const select = vi.fn();
const lean = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  select.mockReturnValue({ lean });
  vi.mocked(UserModel.findOne).mockReturnValue({ select } as never);
  vi.mocked(UserModel.findOneAndUpdate).mockReturnValue({ lean } as never);
});

it('loads the signed-in account settings and supplies defaults for existing accounts', async () => {
  lean.mockResolvedValue({});
  await expect(getPlayerWindow(owner)).resolves.toEqual(defaultPlayerWindow);
  expect(UserModel.findOne).toHaveBeenCalledWith({ _id: { $eq: owner } });
  expect(select).toHaveBeenCalledWith('playerWindow');
  expect(UserModel.findOneAndUpdate).not.toHaveBeenCalled();
});

it('updates only supplied window settings without inserting another record', async () => {
  lean.mockResolvedValue({
    playerWindow: { open: false, category: 'Reciters' },
  });
  await expect(savePlayerWindow(owner, { open: false })).resolves.toMatchObject(
    {
      open: false,
      category: 'Reciters',
    }
  );
  expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: { $eq: owner } },
    { $set: { 'playerWindow.open': false } },
    {
      returnDocument: 'after',
      projection: { playerWindow: 1 },
      timestamps: false,
    }
  );
});

it('rejects invalid config and unexpected request fields', () => {
  expect(playerWindowPatchSchema.safeParse({ open: 'true' }).success).toBe(
    false
  );
  expect(playerWindowPatchSchema.safeParse({ view: 'other' }).success).toBe(
    false
  );
  expect(
    playerWindowPatchSchema.safeParse({ accountStatus: 'active' }).success
  ).toBe(false);
});
