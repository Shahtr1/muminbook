import { Router } from 'express';
import { downloadAccountHandler } from '../controllers/account-download.controller.js';
import {
  deactivateHandler,
  requestDeactivationHandler,
} from '../controllers/account-lifecycle.controller.js';
import {
  getUserHandler,
  updateProfileHandler,
} from '../controllers/user.controller.js';

const userRoutes = Router();

// prefix user
userRoutes.get('/', getUserHandler);
userRoutes.patch('/profile', updateProfileHandler);
userRoutes.get('/account/download', downloadAccountHandler);
userRoutes.post('/account/deactivation/code', requestDeactivationHandler);
userRoutes.post('/account/deactivation', deactivateHandler);

export default userRoutes;
