import { Router } from 'express';
import { recordAppUsageHandler } from '../controllers/app-usage.controller.js';
import {
  createDeleteWindowHandler,
  createGetWindowsHandler,
} from '../controllers/window.controller.js';
import type { WindowContentHandlers } from '../services/delete-window.service.js';
import { provisionExampleStudy } from '../services/example-study.service.js';
import {
  getSadaWindowHandler,
  createSadaPlaylistHandler,
  saveSadaWindowHandler,
  updateSadaPlaylistHandler,
} from '../controllers/sada-window.controller.js';

export function createWindowRouter(contentHandlers: WindowContentHandlers) {
  const router = Router();

  router.get('/', createGetWindowsHandler(provisionExampleStudy));
  router.post('/usage', recordAppUsageHandler);
  router.get('/sada', getSadaWindowHandler);
  router.patch('/sada', saveSadaWindowHandler);
  router.post('/sada/playlists', createSadaPlaylistHandler);
  router.patch('/sada/playlists', updateSadaPlaylistHandler);
  router.delete('/:id', createDeleteWindowHandler(contentHandlers));

  return router;
}
