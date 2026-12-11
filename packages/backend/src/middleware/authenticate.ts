import { RequestHandler } from 'express';
import appAssert from '@muminbook/server/utils/appAssert';
import { FORBIDDEN, UNAUTHORIZED } from '@muminbook/server/constants/http';
import AppErrorCode from '@muminbook/server/constants/appErrorCode';
import { AccessTokenPayload, verifyToken } from '../features/auth/jwt.js';
import RoleType from '../features/auth/roleType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';
import SessionModel from '../features/account/models/session.model.js';
import { isCurrentSessionVersion } from '../features/account/services/session.service.js';
import catchErrors from '@muminbook/server/utils/catchErrors';

const authenticate = (isAdmin: boolean = false): RequestHandler => {
  return catchErrors(async (req, _res, next) => {
    const accessToken = req.cookies.accessToken as string | undefined;
    appAssert(
      accessToken,
      UNAUTHORIZED,
      'Not authorized',
      AppErrorCode.InvalidAccessToken
    );

    const { error, payload } = verifyToken<AccessTokenPayload>(accessToken);
    appAssert(
      payload,
      UNAUTHORIZED,
      error === 'jwt expired' ? 'Token expired' : 'Invalid token',
      AppErrorCode.InvalidAccessToken
    );

    const hasValidRole =
      (payload.role === RoleType.User || payload.role === RoleType.Admin) &&
      (!isAdmin || payload.role === RoleType.Admin);

    appAssert(
      hasValidRole,
      FORBIDDEN,
      'Forbidden',
      AppErrorCode.ForbiddenAccessToken
    );

    const session = await SessionModel.findOne({
      _id: payload.sessionId,
      userId: payload.userId,
      expiresAt: { $gt: new Date() },
    });
    appAssert(
      session &&
        (await isCurrentSessionVersion(session.userId, session.sessionVersion)),
      UNAUTHORIZED,
      'Session expired or revoked',
      AppErrorCode.InvalidAccessToken
    );

    req.role = payload.role;
    req.userId = payload.userId as PrimaryId;
    req.sessionId = payload.sessionId as PrimaryId;
    next();
  });
};

export default authenticate;
