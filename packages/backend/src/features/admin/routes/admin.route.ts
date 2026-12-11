import { Router } from 'express';
import {
  adminSupportActionHandler,
  getAdminAuditHandler,
  getAdminUserHandler,
  listAdminUsersHandler,
} from '../controllers/admin.controller.js';

const adminRoutes = Router();

adminRoutes.get('/users', listAdminUsersHandler);
adminRoutes.get('/users/:id', getAdminUserHandler);
adminRoutes.get('/users/:id/audit', getAdminAuditHandler);
adminRoutes.post('/users/:id/actions/:action', adminSupportActionHandler);

export default adminRoutes;
