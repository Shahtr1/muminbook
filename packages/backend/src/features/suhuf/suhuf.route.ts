import { Router } from 'express';
import {
  configSuhufHandler,
  createSuhufHandler,
  getSuhufHandler,
  renameSuhufHandler,
} from './suhuf.controller.js';

const suhufRoutes = Router();

// prefix suhuf
suhufRoutes.post('/', createSuhufHandler);
suhufRoutes.get('/:id', getSuhufHandler);
suhufRoutes.patch('/:id/rename', renameSuhufHandler);
suhufRoutes.patch('/:id/config', configSuhufHandler);

export default suhufRoutes;
