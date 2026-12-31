import { Router, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { interactiveRateLimitOptions } from '@muminbook/server/interactiveRateLimit';
import {
  requestPrimaryEmailHandler,
  startEmailRecoveryHandler,
  verifyPrimaryEmailHandler,
  verifyRecoveryCodeHandler,
} from '../../account/controllers/account-recovery.controller.js';
import {
  confirmDeletionHandler,
  reactivateHandler,
  requestDeletionCodeHandler,
} from '../../account/controllers/account-lifecycle.controller.js';
import {
  registerHandler,
  loginHandler,
  logoutHandler,
  refreshHandler,
  verifyEmailHandler,
  sendPasswordResetHandler,
  resetPasswordHandler,
  reverifyEmailHandler,
} from '../controllers/auth.controller.js';

export function createAuthRoutes(
  downloadDeactivatedAccountHandler: RequestHandler
) {
  const authRoutes = Router();
  const credentialLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Try again shortly.' },
  });
  const recoveryLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests. Try again shortly.' },
  });
  const refreshLimit = rateLimit({
    ...interactiveRateLimitOptions,
    limit: 120,
  });

  // prefix: /auth
  authRoutes.post('/register', credentialLimit, registerHandler);
  authRoutes.post('/login', credentialLimit, loginHandler);
  authRoutes.post(
    '/deactivated/reactivate',
    credentialLimit,
    reactivateHandler
  );
  authRoutes.get('/deactivated/download', downloadDeactivatedAccountHandler);
  authRoutes.post(
    '/deactivated/deletion/code',
    recoveryLimit,
    requestDeletionCodeHandler(true)
  );
  authRoutes.post(
    '/deactivated/deletion',
    recoveryLimit,
    confirmDeletionHandler(true)
  );
  authRoutes.post('/refresh', refreshLimit, refreshHandler);
  // The browser sends the path-scoped refresh cookie on this route.
  authRoutes.post('/refresh/logout', refreshLimit, logoutHandler);
  authRoutes.post('/email/verify', credentialLimit, verifyEmailHandler);
  authRoutes.post('/email/reverify', credentialLimit, reverifyEmailHandler);
  authRoutes.post(
    '/password/forgot',
    credentialLimit,
    sendPasswordResetHandler
  );
  authRoutes.post('/password/reset', credentialLimit, resetPasswordHandler);
  authRoutes.use('/email/recovery', recoveryLimit);
  authRoutes.post('/email/recovery/code', startEmailRecoveryHandler);
  authRoutes.post('/email/recovery/verify', verifyRecoveryCodeHandler);
  authRoutes.post('/email/recovery/new/code', requestPrimaryEmailHandler);
  authRoutes.post('/email/recovery/new/verify', verifyPrimaryEmailHandler);
  return authRoutes;
}
