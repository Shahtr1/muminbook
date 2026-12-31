import { createHash } from 'node:crypto';
/**
 * @fileoverview Auth Service Test Suite
 *
 * Tests key authentication service flows:
 * - Registration and account creation
 * - Login with credentials
 * - Token refresh and session management
 * - Email verification
 * - Password reset
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  loginUser,
  refreshUserAccessToken,
  verifyEmail,
  resetPassword,
  sendVerifyEmailLink,
  sendPasswordResetEmail,
} from '../services/auth.service.js';
import UserModel from '../../account/models/user.model.js';
import SessionModel from '../../account/models/session.model.js';
import UserRoleModel from '../models/user-role.model.js';
import VerificationCodeModel from '../models/verification-code.model.js';
import { signToken, verifyToken } from '../jwt.js';
import { hashValue } from '../bcrypt.js';
import { Types } from 'mongoose';
import RoleType from '../roleType.js';
import AppError from '@muminbook/server/utils/AppError';
import { issueVerificationToken } from '../verification-token.js';
import VerificationCodeType from '../verificationCodeType.js';
import { sendMail } from '../../../utils/sendMail.js';

vi.mock('../../account/models/user.model');
vi.mock('../../account/models/session.model');
vi.mock('../models/user-role.model');
vi.mock('../models/verification-code.model');
vi.mock('../jwt');
vi.mock('../bcrypt');
vi.mock('../../../utils/sendMail');

describe('Auth Service - Core Flows', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(sendMail).mockResolvedValue({
      data: { id: 'email-id' },
      error: null,
      headers: null,
    });
  });

  it('stores only the digest of a random verification token', async () => {
    const userId = new Types.ObjectId();
    const expiresAt = new Date();
    const purpose = VerificationCodeType.PasswordReset;
    const token = await issueVerificationToken(userId, purpose, expiresAt);
    const otherToken = await issueVerificationToken(userId, purpose, expiresAt);
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(otherToken).not.toBe(token);
    expect(VerificationCodeModel.create).toHaveBeenNthCalledWith(1, {
      userId,
      type: purpose,
      expiresAt,
      tokenHash: createHash('sha256').update(token).digest('hex'),
    });
  });

  it.each([
    ['email verification', sendVerifyEmailLink],
    ['password reset', sendPasswordResetEmail],
  ] as const)('uses literal email equality for %s', async (_name, sendLink) => {
    const email = 'user@example.com';
    vi.mocked(UserModel.findOne).mockResolvedValue(null);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      await sendLink(email);

      expect(UserModel.findOne).toHaveBeenCalledWith({ email: { $eq: email } });
      expect(VerificationCodeModel.create).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  describe('loginUser', () => {
    it.each([
      { roles: [RoleType.User], expected: RoleType.User },
      { roles: [RoleType.User, RoleType.Admin], expected: RoleType.Admin },
      { roles: [RoleType.Admin, RoleType.User], expected: RoleType.Admin },
    ])(
      'issues $expected access at login for $roles',
      async ({ roles, expected }) => {
        const mockUserId = new Types.ObjectId();
        const mockSessionId = new Types.ObjectId();
        const mockRoleId = new Types.ObjectId();

        const mockUser = {
          _id: mockUserId,
          sessionVersion: 'current',
          email: 'user@example.com',
          comparePassword: vi.fn().mockResolvedValue(true),
          omitPassword: vi.fn().mockReturnValue({ _id: mockUserId }),
        };

        vi.mocked(UserModel.findOne).mockResolvedValue(mockUser as any);
        vi.mocked(SessionModel.create).mockResolvedValue({
          _id: mockSessionId,
        } as any);

        const populateMock = vi
          .fn()
          .mockResolvedValue(
            roles.map((type) => ({ roleId: { _id: mockRoleId, type } }))
          );
        vi.mocked(UserRoleModel.find).mockReturnValue({
          populate: populateMock,
        } as any);

        vi.mocked(signToken)
          .mockReturnValueOnce('refresh-token')
          .mockReturnValueOnce('access-token');

        const result = await loginUser({
          email: 'user@example.com',
          password: 'Password123!',
        });

        expect(mockUser.comparePassword).toHaveBeenCalledWith('Password123!');
        expect(SessionModel.create).toHaveBeenCalled();
        expect(signToken).toHaveBeenLastCalledWith({
          userId: mockUserId,
          sessionId: mockSessionId,
          role: expected,
        });
        expect(result).toHaveProperty('accessToken');
        expect(result).toHaveProperty('refreshToken');
      }
    );

    it('should reject invalid password', async () => {
      const mockUser = {
        comparePassword: vi.fn().mockResolvedValue(false),
      };

      vi.mocked(UserModel.findOne).mockResolvedValue(mockUser as any);

      await expect(
        loginUser({ email: 'user@example.com', password: 'wrong' })
      ).rejects.toThrow(AppError);
    });

    it('should reject non-existent user', async () => {
      vi.mocked(UserModel.findOne).mockResolvedValue(null);

      await expect(
        loginUser({ email: 'nonexistent@example.com', password: 'pass' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('refreshUserAccessToken', () => {
    beforeEach(() => {
      vi.mocked(UserModel.exists).mockResolvedValue({
        _id: new Types.ObjectId(),
      });
    });
    it.each([
      { roles: [RoleType.User], expected: RoleType.User },
      { roles: [RoleType.User, RoleType.Admin], expected: RoleType.Admin },
    ])(
      'issues $expected access at refresh for $roles',
      async ({ roles, expected }) => {
        const mockSessionId = new Types.ObjectId();
        const mockUserId = new Types.ObjectId();

        vi.mocked(verifyToken).mockReturnValue({
          payload: { sessionId: mockSessionId },
          error: null,
        } as any);

        const mockSession = {
          _id: mockSessionId,
          sessionVersion: 'current',
          userId: mockUserId,
          expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          save: vi.fn(),
        };
        vi.mocked(SessionModel.findById).mockResolvedValue(mockSession as any);

        const populateMock = vi
          .fn()
          .mockResolvedValue(roles.map((type) => ({ roleId: { type } })));
        vi.mocked(UserRoleModel.find).mockReturnValue({
          populate: populateMock,
        } as any);

        vi.mocked(signToken).mockReturnValue('new-access-token');

        const result = await refreshUserAccessToken('valid-refresh-token');

        expect(result).toHaveProperty('accessToken');
        expect(signToken).toHaveBeenLastCalledWith({
          userId: mockUserId,
          sessionId: mockSessionId,
          role: expected,
        });
      }
    );

    it('should refresh session if expiring soon', async () => {
      const mockSessionId = new Types.ObjectId();

      vi.mocked(verifyToken).mockReturnValue({
        payload: { sessionId: mockSessionId },
        error: null,
      } as any);

      const mockSession = {
        _id: mockSessionId,
        sessionVersion: 'current',
        userId: new Types.ObjectId(),
        expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000), // 12 hours
        save: vi.fn(),
      };
      vi.mocked(SessionModel.findById).mockResolvedValue(mockSession as any);

      const mockUserRole = {
        roleId: { type: RoleType.User },
      };
      const populateMock = vi.fn().mockResolvedValue([mockUserRole]);
      vi.mocked(UserRoleModel.find).mockReturnValue({
        populate: populateMock,
      } as any);

      vi.mocked(signToken)
        .mockReturnValueOnce('new-refresh')
        .mockReturnValueOnce('new-access');

      const result = await refreshUserAccessToken('token');

      expect(mockSession.save).toHaveBeenCalled();
      expect(result.newRefreshToken).toBeDefined();
    });

    it('should reject expired session', async () => {
      vi.mocked(verifyToken).mockReturnValue({
        payload: { sessionId: new Types.ObjectId() },
        error: null,
      } as any);

      vi.mocked(SessionModel.findById).mockResolvedValue({
        expiresAt: new Date(Date.now() - 1000),
      } as any);

      await expect(refreshUserAccessToken('token')).rejects.toThrow(AppError);
    });

    it('should reject invalid refresh token', async () => {
      vi.mocked(verifyToken).mockReturnValue({
        payload: null,
        error: 'invalid',
      } as any);

      await expect(refreshUserAccessToken('invalid')).rejects.toThrow(AppError);
    });

    it('rejects refresh from before a password reset', async () => {
      const sessionId = new Types.ObjectId();
      const userId = new Types.ObjectId();
      vi.mocked(verifyToken).mockReturnValue({
        payload: { sessionId },
        error: null,
      });
      vi.mocked(SessionModel.findById).mockResolvedValue({
        userId,
        sessionVersion: 'previous-version',
        expiresAt: new Date(Date.now() + 60_000),
      });
      vi.mocked(UserModel.exists).mockResolvedValue(null);

      await expect(refreshUserAccessToken('old-refresh')).rejects.toThrow(
        'Session expired'
      );
      expect(signToken).not.toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    it('should verify email with valid code', async () => {
      const token = 'a'.repeat(64);
      const mockUserId = new Types.ObjectId();

      const mockCode = {
        userId: mockUserId,
      };

      vi.mocked(VerificationCodeModel.findOneAndDelete).mockResolvedValue(
        mockCode as any
      );

      const mockUser = {
        _id: mockUserId,
        verified: true,
        omitPassword: vi
          .fn()
          .mockReturnValue({ _id: mockUserId, verified: true }),
      };

      vi.mocked(UserModel.findByIdAndUpdate).mockResolvedValue(mockUser as any);

      const result = await verifyEmail(token);

      expect(UserModel.findByIdAndUpdate).toHaveBeenCalledWith(
        mockUserId,
        { verified: true },
        { returnDocument: 'after' }
      );
      expect(VerificationCodeModel.findOneAndDelete).toHaveBeenCalledWith(
        expect.objectContaining({
          tokenHash: createHash('sha256').update(token).digest('hex'),
          expiresAt: { $gt: expect.any(Date) },
        })
      );
      expect(result.user.verified).toBe(true);
    });

    it('should reject invalid verification code', async () => {
      vi.mocked(VerificationCodeModel.findOneAndDelete).mockResolvedValue(null);

      await expect(verifyEmail('invalid')).rejects.toThrow(AppError);
    });
  });

  describe('resetPassword', () => {
    it('should reset password and delete sessions', async () => {
      const token = 'a'.repeat(64);
      const mockUserId = new Types.ObjectId();

      const mockCode = {
        userId: mockUserId,
      };

      vi.mocked(VerificationCodeModel.findOneAndDelete)
        .mockResolvedValueOnce(mockCode as any)
        .mockResolvedValue(null);
      vi.mocked(hashValue).mockResolvedValue('hashed-password');

      const mockUser = {
        _id: mockUserId,
        email: 'user@example.com',
        omitPassword: vi.fn().mockReturnValue({ _id: mockUserId }),
      };

      vi.mocked(UserModel.findOneAndUpdate).mockResolvedValue(mockUser as any);
      vi.mocked(SessionModel.deleteMany).mockResolvedValue({
        deletedCount: 2,
      } as any);

      const result = await resetPassword({
        password: 'NewPass123!',
        verificationCode: token,
      });

      expect(hashValue).toHaveBeenCalledWith('NewPass123!');
      expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: mockUserId, sessionVersion: null },
        { password: 'hashed-password', sessionVersion: expect.any(String) },
        { returnDocument: 'before' }
      );
      expect(SessionModel.deleteMany).toHaveBeenCalledWith({
        userId: mockUserId,
        sessionVersion: null,
      });
      expect(VerificationCodeModel.deleteMany).toHaveBeenCalledWith({
        userId: mockUserId,
        sessionVersion: null,
        type: VerificationCodeType.PasswordReset,
      });
      expect(VerificationCodeModel.findOneAndDelete).toHaveBeenCalledWith(
        expect.objectContaining({
          tokenHash: createHash('sha256').update(token).digest('hex'),
          expiresAt: { $gt: expect.any(Date) },
        })
      );
      expect(result.user).toBeDefined();
      expect(sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Your Muminbook password was changed',
        })
      );
      await expect(
        resetPassword({ password: 'OtherPass123!', verificationCode: token })
      ).rejects.toThrow('Invalid or expired verification code');
      expect(UserModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
    });

    it('rejects a reset link issued before the account credentials changed', async () => {
      const userId = new Types.ObjectId();
      vi.mocked(VerificationCodeModel.findOneAndDelete).mockResolvedValue({
        userId,
        sessionVersion: 'previous-version',
      } as any);
      vi.mocked(hashValue).mockResolvedValue('hashed-password');
      vi.mocked(UserModel.findOneAndUpdate).mockResolvedValue(null);

      await expect(
        resetPassword({
          password: 'NewPass123!',
          verificationCode: 'b'.repeat(64),
        })
      ).rejects.toThrow('Invalid or expired verification code');
      expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: userId, sessionVersion: 'previous-version' },
        expect.anything(),
        expect.anything()
      );
      expect(SessionModel.deleteMany).not.toHaveBeenCalled();
    });

    it('should reject invalid verification code', async () => {
      vi.mocked(VerificationCodeModel.findOneAndDelete).mockResolvedValue(null);

      await expect(
        resetPassword({ password: 'pass', verificationCode: 'invalid' })
      ).rejects.toThrow(AppError);
    });
  });
});
