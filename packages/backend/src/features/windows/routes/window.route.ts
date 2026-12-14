import { Router } from 'express';
import {
  createDeleteWindowHandler,
  getWindowsHandler,
} from '../controllers/window.controller.js';
import type { WindowContentHandlers } from '../services/delete-window.service.js';
import {
  getPlayerWindowHandler,
  createPlayerPlaylistHandler,
  savePlayerWindowHandler,
  updatePlayerPlaylistHandler,
} from '../controllers/player-window.controller.js';

export function createWindowRouter(contentHandlers: WindowContentHandlers) {
  const router = Router();

  router.get('/', getWindowsHandler);
  router.get('/player', getPlayerWindowHandler);
  router.patch('/player', savePlayerWindowHandler);
  router.post('/player/playlists', createPlayerPlaylistHandler);
  router.patch('/player/playlists', updatePlayerPlaylistHandler);
  router.delete('/:id', createDeleteWindowHandler(contentHandlers));

  return router;
}
