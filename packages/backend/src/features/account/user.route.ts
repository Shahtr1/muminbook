import { Router } from 'express';
import { getUserHandler } from './user.controller.js';

const userRoutes = Router();

// prefix user
userRoutes.get('/', getUserHandler);

export default userRoutes;
