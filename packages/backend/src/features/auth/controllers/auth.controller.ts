import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  createAccount,
  loginUser,
  refreshUserAccessToken,
  resetPassword,
  sendPasswordResetEmail,
  sendVerifyEmailLink,
  verifyEmail,
} from '../services/auth.service.js';
import { CREATED, OK, UNAUTHORIZED } from '@muminbook/server/constants/http';
import {
  clearAuthCookies,
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
  setAuthCookies,
} from '../cookies.js';
import {
  emailSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verificationCodeSchema,
} from '../schemas/auth.schema.js';
import {
  type RefreshTokenPayload,
  refreshTokenSignOptions,
  verifyToken,
} from '../jwt.js';
import SessionModel from '../../account/models/session.model.js';
import appAssert from '@muminbook/server/utils/appAssert';

export const registerHandler = catchErrors(async (req, res) => {
  const request = registerSchema.parse({
    ...req.body,
    userAgent: req.headers['user-agent'],
  });

  const { user, accessToken, refreshToken } = await createAccount(request);

  return setAuthCookies({ res, accessToken, refreshToken })
    .status(CREATED)
    .json(user);
});

export const loginHandler = catchErrors(async (req, res) => {
  const request = loginSchema.parse({
    ...req.body,
    userAgent: req.headers['user-agent'],
  });

  const result = await loginUser(request);
  if ('deactivatedToken' in result && result.deactivatedToken) {
    return clearAuthCookies(res)
      .cookie('deactivatedAccount', result.deactivatedToken, {
        ...getAccessTokenCookieOptions(),
        secure: true,
        httpOnly: true,
      })
      .status(OK)
      .json({ accountStatus: 'deactivated' });
  }
  const { accessToken, refreshToken } = result;
  appAssert(
    accessToken && refreshToken,
    UNAUTHORIZED,
    'Sign in again to continue'
  );

  return setAuthCookies({ res, accessToken, refreshToken })
    .status(OK)
    .json({ message: 'Login successful' });
});

export const logoutHandler = catchErrors(async (req, res) => {
  const accessToken = req.cookies.accessToken as string | undefined;
  const refreshToken = req.cookies.refreshToken as string | undefined;
  const refreshSessionId =
    refreshToken &&
    verifyToken<RefreshTokenPayload>(refreshToken, {
      secret: refreshTokenSignOptions.secret,
    }).payload?.sessionId;
  const sessionId =
    refreshSessionId || verifyToken(accessToken || '').payload?.sessionId;
  if (sessionId) {
    await SessionModel.findByIdAndDelete(sessionId);
  }

  return clearAuthCookies(res)
    .status(OK)
    .json({ message: 'Logout successful' });
});

export const refreshHandler = catchErrors(async (req, res) => {
  const refreshToken = req.cookies.refreshToken as string | undefined;
  appAssert(refreshToken, UNAUTHORIZED, 'Missing refresh token');

  const { accessToken, newRefreshToken } =
    await refreshUserAccessToken(refreshToken);

  if (newRefreshToken) {
    res.cookie('refreshToken', newRefreshToken, getRefreshTokenCookieOptions());
  }

  return res
    .status(OK)
    .cookie('accessToken', accessToken, getAccessTokenCookieOptions())
    .json({ message: 'Access Token refreshed' });
});

export const verifyEmailHandler = catchErrors(async (req, res) => {
  const verificationCode = verificationCodeSchema.parse(
    req.body?.verificationCode
  );

  await verifyEmail(verificationCode);

  return res.status(OK).json({ message: 'Email verified' });
});

export const reverifyEmailHandler = catchErrors(async (req, res) => {
  const email = emailSchema.parse(req.body?.email);
  await sendVerifyEmailLink(email);
  return res.status(OK).json({ message: 'Verification link sent' });
});

export const sendPasswordResetHandler = catchErrors(async (req, res) => {
  const email = emailSchema.parse(req.body?.email);

  await sendPasswordResetEmail(email);

  return res.status(OK).json({ message: 'Password reset email sent' });
});

export const resetPasswordHandler = catchErrors(async (req, res) => {
  const request = resetPasswordSchema.parse(req.body);

  await resetPassword(request);

  return clearAuthCookies(res)
    .status(OK)
    .json({ message: 'Password reset successful' });
});
