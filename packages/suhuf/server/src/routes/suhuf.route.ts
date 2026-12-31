import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { interactiveRateLimitOptions } from '@muminbook/server/interactiveRateLimit';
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
import type { HasSuhufWindow } from '../services/opening-workspace.service.js';
import {
  createOpenSourceHandler,
  getFileWorkspaceHandler,
  createGetBookWorkspacesHandler,
} from '../controllers/open-source.controller.js';

export function createSuhufRouter(
  createWindow: CreateSuhufWindow,
  getFileStates: GetOwnedFileStates,
  hasWindow?: HasSuhufWindow
) {
  const router = Router();
  router.use(rateLimit(interactiveRateLimitOptions));
  router.post(
    '/open',
    createOpenSourceHandler(createWindow, getFileStates, hasWindow)
  );
  router.get('/files/:fileId/workspace', getFileWorkspaceHandler);
  router.get(
    '/books/:source/workspaces',
    createGetBookWorkspacesHandler(hasWindow)
  );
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
