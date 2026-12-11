import { Router } from 'express';
import type { CreateSuhufWindow } from './create-suhuf.service.js';
import {
  configSuhufHandler,
  createSuhufHandler,
  getSuhufHandler,
  renameSuhufHandler,
} from './suhuf.controller.js';

export function createSuhufRouter(createWindow: CreateSuhufWindow) {
  const router = Router();
  router.post('/', createSuhufHandler(createWindow));
  router.get('/:id', getSuhufHandler);
  router.patch('/:id/rename', renameSuhufHandler);
  router.patch('/:id/config', configSuhufHandler);
  return router;
}
