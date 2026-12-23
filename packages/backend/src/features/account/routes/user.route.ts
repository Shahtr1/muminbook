import { Router } from 'express';
import { downloadAccountHandler } from '../controllers/account-download.controller.js';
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

const userRoutes = Router();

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

export default userRoutes;
