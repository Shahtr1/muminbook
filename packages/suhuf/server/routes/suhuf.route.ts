import { Router } from 'express';
import { getChapterRecitationHandler } from '../controllers/chapter-recitation.controller.js';
import type { ReadChapterRecitation } from '../services/chapter-recitation.service.js';
import type { CreateSuhufWindow } from '../services/create-suhuf.service.js';
import {
  getQuranReadingPreferencesHandler,
  saveQuranReadingPreferencesHandler,
} from '../controllers/quran-reading-preferences.controller.js';
import {
  configSuhufHandler,
  createSuhufHandler,
  getSuhufHandler,
  renameSuhufHandler,
} from '../controllers/suhuf.controller.js';

export function createSuhufRouter(
  createWindow: CreateSuhufWindow,
  readRecitation: ReadChapterRecitation
) {
  const router = Router();
  router.post('/', createSuhufHandler(createWindow));
  router.get(
    '/quran-recitations/:recordingSetId/:surah',
    getChapterRecitationHandler(readRecitation)
  );
  router.get('/quran-reading-preferences', getQuranReadingPreferencesHandler);
  router.patch(
    '/quran-reading-preferences',
    saveQuranReadingPreferencesHandler
  );
  router.get('/:id', getSuhufHandler);
  router.patch('/:id/rename', renameSuhufHandler);
  router.patch('/:id/config', configSuhufHandler);
  return router;
}
