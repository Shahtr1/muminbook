import { Router } from 'express';
import {
  createDeleteWindowHandler,
  getWindowsHandler,
} from '../controllers/window.controller.js';
import type { WindowContentHandlers } from '../services/delete-window.service.js';
import {
  getPlayerWindowHandler,
  savePlayerWindowHandler,
} from '../controllers/player-window.controller.js';

export function createWindowRouter(contentHandlers: WindowContentHandlers) {
  const router = Router();

  router.get('/', getWindowsHandler);
  router.get('/player', getPlayerWindowHandler);
  router.patch('/player', savePlayerWindowHandler);
  router.delete('/:id', createDeleteWindowHandler(contentHandlers));

  return router;
}
