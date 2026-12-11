import { Router } from 'express';
import {
  inviteUserHandler,
  listInvitationsHandler,
} from '../controllers/admin-invitations.controller.js';
import {
  adminAccountStateHandler,
  adminSupportActionHandler,
  getAdminAuditHandler,
  getAdminUserHandler,
  listAdminUsersHandler,
} from '../controllers/admin.controller.js';

const adminRoutes = Router();
adminRoutes.get('/invitations', listInvitationsHandler);
adminRoutes.post('/invitations', inviteUserHandler);

adminRoutes.get('/users', listAdminUsersHandler);
adminRoutes.get('/users/:id', getAdminUserHandler);
adminRoutes.get('/users/:id/audit', getAdminAuditHandler);
adminRoutes.post('/users/:id/actions/:action', adminSupportActionHandler);
adminRoutes.post('/users/:id/state/:action', adminAccountStateHandler);

export default adminRoutes;
