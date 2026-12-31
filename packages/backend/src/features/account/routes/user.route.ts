import { Router, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { interactiveRateLimitOptions } from '@muminbook/server/interactiveRateLimit';
import {
  requestBackupEmailHandler,
  verifyBackupEmailHandler,
} from '../controllers/account-recovery.controller.js';
import {
  confirmDeletionHandler,
  deactivateHandler,
  requestDeactivationHandler,
  requestDeletionCodeHandler,
} from '../controllers/account-lifecycle.controller.js';
import {
  getUserHandler,
  updateAppsDashboardHandler,
  updateProfileHandler,
} from '../controllers/user.controller.js';
import { accountRateLimit } from '../../../middleware/accountRateLimit.js';

export function createUserRoutes(downloadAccountHandler: RequestHandler) {
  const userRoutes = Router();
  userRoutes.use(rateLimit(interactiveRateLimitOptions));
  userRoutes.use(
    '/account',
    accountRateLimit(30, 15 * 60_000, (request) => request.method === 'POST')
  );

  // prefix user
  userRoutes.get('/', getUserHandler);
  userRoutes.patch('/profile', updateProfileHandler);
  userRoutes.patch('/apps-dashboard', updateAppsDashboardHandler);
  userRoutes.get('/account/download', downloadAccountHandler);
  userRoutes.post('/account/deactivation/code', requestDeactivationHandler);
  userRoutes.post('/account/deactivation', deactivateHandler);
  userRoutes.post('/account/deletion/code', requestDeletionCodeHandler());
  userRoutes.post('/account/deletion', confirmDeletionHandler());
  userRoutes.post('/account/backup-email/code', requestBackupEmailHandler);
  userRoutes.post('/account/backup-email', verifyBackupEmailHandler);
  return userRoutes;
}
