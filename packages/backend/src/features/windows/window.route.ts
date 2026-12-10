import { Router } from 'express';
import {
  createDeleteWindowHandler,
  getWindowsHandler,
} from './window.controller.js';
import type { WindowContentHandlers } from './delete-window.service.js';

export function createWindowRouter(contentHandlers: WindowContentHandlers) {
  const router = Router();

  router.get('/', getWindowsHandler);
  router.delete('/:id', createDeleteWindowHandler(contentHandlers));

  return router;
}
