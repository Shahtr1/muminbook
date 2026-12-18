import { Router } from 'express';
import type { CreateSuhufWindow } from '../services/create-suhuf.service.js';
import {
  getQuranReadingPreferencesHandler,
  saveQuranReadingPreferencesHandler,
} from '../controllers/quran-reading-preferences.controller.js';
import {
  createConfigSuhufHandler,
  createSuhufHandler,
  createGetSuhufHandler,
  renameSuhufHandler,
} from '../controllers/suhuf.controller.js';

import type { GetOwnedFileStates } from '../services/workspace-files.service.js';

export function createSuhufRouter(
  createWindow: CreateSuhufWindow,
  getFileStates: GetOwnedFileStates
) {
  const router = Router();
  router.post('/', createSuhufHandler(createWindow));
  router.get('/quran-reading-preferences', getQuranReadingPreferencesHandler);
  router.patch(
    '/quran-reading-preferences',
    saveQuranReadingPreferencesHandler
  );
  router.get('/:id', createGetSuhufHandler(getFileStates));
  router.patch('/:id/rename', renameSuhufHandler);
  router.patch('/:id/config', createConfigSuhufHandler(getFileStates));
  return router;
}
