import { Router } from 'express';
import {
  getAdminUserHandler,
  listAdminUsersHandler,
} from '../controllers/admin.controller.js';

const adminRoutes = Router();

adminRoutes.get('/users', listAdminUsersHandler);
adminRoutes.get('/users/:id', getAdminUserHandler);

export default adminRoutes;
