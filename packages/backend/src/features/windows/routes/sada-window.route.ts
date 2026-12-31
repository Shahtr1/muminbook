import { Router } from 'express';
import {
  createSadaPlaylistHandler,
  getSadaWindowHandler,
  saveSadaWindowHandler,
  updateSadaPlaylistHandler,
} from '../controllers/sada-window.controller.js';

export function createSadaWindowRouter() {
  const router = Router();
  router.get('/', getSadaWindowHandler);
  router.patch('/', saveSadaWindowHandler);
  router.post('/playlists', createSadaPlaylistHandler);
  router.patch('/playlists', updateSadaPlaylistHandler);
  return router;
}
