import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppErrorCode from '@muminbook/server/constants/appErrorCode';
import { FORBIDDEN, UNAUTHORIZED } from '@muminbook/server/constants/http';
import SessionModel from '../../features/account/models/session.model.js';
import UserModel from '../../features/account/models/user.model.js';
import { verifyToken } from '../../features/auth/jwt.js';
import RoleType from '../../features/auth/roleType.js';
import authenticate from '../authenticate.js';

vi.mock('../../features/auth/jwt.js');
vi.mock('../../features/account/models/session.model.js');
vi.mock('../../features/account/models/user.model.js');

describe('authenticate', () => {
  const userId = new Types.ObjectId();
  const sessionId = new Types.ObjectId();
  const next = vi.fn();
  let req: Partial<Request>;
  type Session = NonNullable<Awaited<ReturnType<typeof SessionModel.findOne>>>;

  beforeEach(() => {
    vi.resetAllMocks();
    req = { cookies: { accessToken: 'access-token' } };
    vi.mocked(verifyToken).mockReturnValue({
      payload: { userId, sessionId, role: RoleType.User },
      error: null,
    });
    vi.mocked(SessionModel.findOne).mockResolvedValue({
      userId,
      sessionVersion: 'current',
    } as Session);
    vi.mocked(UserModel.exists).mockResolvedValue({ _id: userId });
  });

  const run = (isAdmin = false) =>
    authenticate(isAdmin)(req as Request, {} as Response, next);

  it.each([RoleType.User, RoleType.Admin])(
    'authenticates an active %s session',
    async (role) => {
      vi.mocked(verifyToken).mockReturnValue({
        payload: { userId, sessionId, role },
        error: null,
      });
      await run(role === RoleType.Admin);

      expect(SessionModel.findOne).toHaveBeenCalledWith({
        _id: sessionId,
        userId,
        expiresAt: { $gt: expect.any(Date) },
      });
      expect(UserModel.exists).toHaveBeenCalledWith({
        _id: userId,
        sessionVersion: 'current',
        accountStatus: { $in: ['active', null] },
      });
      expect(req).toMatchObject({ userId, sessionId, role });
      expect(next).toHaveBeenCalledWith();
    }
  );

  it.each([undefined, ''])(
    'rejects a missing or empty access token (%s)',
    async (accessToken) => {
      req.cookies = { accessToken };
      await run();
      expect(verifyToken).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: UNAUTHORIZED,
          errorCode: AppErrorCode.InvalidAccessToken,
          message: 'Not authorized',
        })
      );
    }
  );

  it.each([
    ['invalid signature', 'Invalid token'],
    ['jwt expired', 'Token expired'],
  ])('rejects signed-token failure %s', async (error, message) => {
    vi.mocked(verifyToken).mockReturnValue({ payload: null, error });
    await run();
    expect(SessionModel.findOne).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: UNAUTHORIZED,
        errorCode: AppErrorCode.InvalidAccessToken,
        message,
      })
    );
  });

  it('forbids a regular user from an admin route', async () => {
    await run(true);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: FORBIDDEN,
        errorCode: AppErrorCode.ForbiddenAccessToken,
      })
    );
  });

  it('rejects an already-issued token after logout', async () => {
    await run();
    expect(next).toHaveBeenLastCalledWith();

    vi.mocked(SessionModel.findOne).mockResolvedValue(null);
    await run();
    expect(next).toHaveBeenLastCalledWith(
      expect.objectContaining({
        statusCode: UNAUTHORIZED,
        errorCode: AppErrorCode.InvalidAccessToken,
      })
    );
  });

  it('rejects an already-issued token after password reset while the old session still exists', async () => {
    vi.mocked(SessionModel.findOne).mockResolvedValue({
      userId,
      sessionVersion: 'before-reset',
    } as Session);
    vi.mocked(UserModel.exists).mockResolvedValue(null);
    await run();
    expect(UserModel.exists).toHaveBeenCalledWith({
      _id: userId,
      sessionVersion: 'before-reset',
      accountStatus: { $in: ['active', null] },
    });
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: UNAUTHORIZED,
        errorCode: AppErrorCode.InvalidAccessToken,
      })
    );
  });

  it('forwards database failures without authorizing the request', async () => {
    const error = new Error('Database unavailable');
    vi.mocked(SessionModel.findOne).mockRejectedValue(error);
    await run();
    expect(next).toHaveBeenCalledExactlyOnceWith(error);
  });
});
