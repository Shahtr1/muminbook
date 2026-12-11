import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import UserModel from '../models/user.model.js';
import RoleModel from '../../auth/models/role.model.js';
import {
  deactivateAccount,
  reactivateAccount,
  requestLifecycleCode,
} from '../services/account-lifecycle.service.js';
import {
  consumeAccountChallenge,
  sendAccountChallenge,
} from '../services/account-challenge.service.js';
import {
  signDeactivatedToken,
  verifyDeactivatedToken,
  verifyToken,
} from '../../auth/jwt.js';

vi.mock('../services/account-challenge.service.js');

const user = new UserModel({
  _id: new Types.ObjectId(),
  email: 'user@example.com',
  verified: true,
  sessionVersion: 'current',
});

beforeEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.spyOn(RoleModel, 'findOne').mockResolvedValue(null);
});

it('requires a valid password before sending a deactivation code', async () => {
  vi.spyOn(user, 'comparePassword').mockResolvedValue(false);
  await expect(
    requestLifecycleCode(user, 'deactivate-account', 'wrong-password')
  ).rejects.toThrow('The password is incorrect');
  expect(sendAccountChallenge).not.toHaveBeenCalled();
});

it('deactivates only the verified account and rotates its session version', async () => {
  vi.mocked(consumeAccountChallenge).mockResolvedValue(user.email);
  const update = vi.spyOn(UserModel, 'updateOne').mockResolvedValue({
    acknowledged: true,
    modifiedCount: 1,
    matchedCount: 1,
    upsertedCount: 0,
    upsertedId: null,
  });
  await deactivateAccount(user, '123456');
  expect(update).toHaveBeenCalledWith(
    {
      _id: user._id,
      email: { $eq: user.email },
      verified: true,
      accountStatus: { $in: ['active', null] },
      sessionVersion: 'current',
    },
    {
      $set: {
        accountStatus: 'deactivated',
        accountStatusChangedAt: expect.any(Date),
        sessionVersion: expect.any(String),
      },
    }
  );
});

it('reactivation checks both deactivated status and the approved session version', async () => {
  const update = vi.spyOn(UserModel, 'updateOne').mockResolvedValue({
    acknowledged: true,
    modifiedCount: 0,
    matchedCount: 0,
    upsertedCount: 0,
    upsertedId: null,
  });
  await expect(reactivateAccount(user)).rejects.toThrow(
    'This account is no longer deactivated'
  );
  expect(update).toHaveBeenCalledWith(
    expect.objectContaining({
      accountStatus: 'deactivated',
      sessionVersion: 'current',
    }),
    expect.anything()
  );
});

it('uses an account-only token that regular authentication rejects', () => {
  const token = signDeactivatedToken({
    userId: user._id,
    sessionVersion: 'current',
  });
  expect(verifyDeactivatedToken(token)).toMatchObject({
    userId: user._id.toString(),
    sessionVersion: 'current',
  });
  expect(verifyToken(token).payload).toBeNull();
});
