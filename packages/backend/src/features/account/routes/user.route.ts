import { Router } from 'express';
import {
  getUserHandler,
  updateProfileHandler,
} from '../controllers/user.controller.js';

const userRoutes = Router();

// prefix user
userRoutes.get('/', getUserHandler);
userRoutes.patch('/profile', updateProfileHandler);

export default userRoutes;
