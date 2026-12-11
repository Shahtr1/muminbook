import { Router } from 'express';
import { downloadDeactivatedAccountHandler } from '../../account/controllers/account-download.controller.js';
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

const authRoutes = Router();

// prefix: /auth
authRoutes.post('/register', registerHandler);
authRoutes.post('/login', loginHandler);
authRoutes.post('/deactivated/reactivate', reactivateHandler);
authRoutes.get('/deactivated/download', downloadDeactivatedAccountHandler);
authRoutes.post('/deactivated/deletion/code', requestDeletionCodeHandler(true));
authRoutes.post('/deactivated/deletion', confirmDeletionHandler(true));
authRoutes.post('/refresh', refreshHandler);
// The browser sends the path-scoped refresh cookie on this route.
authRoutes.post('/refresh/logout', logoutHandler);
authRoutes.post('/logout', logoutHandler);
authRoutes.post('/email/verify', verifyEmailHandler);
authRoutes.post('/email/reverify', reverifyEmailHandler);
authRoutes.post('/password/forgot', sendPasswordResetHandler);
authRoutes.post('/password/reset', resetPasswordHandler);

export default authRoutes;
