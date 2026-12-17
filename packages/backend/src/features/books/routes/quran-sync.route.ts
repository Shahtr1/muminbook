import { Router } from 'express';
import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  checkRecitations,
  getRecitationSyncStatus,
  publishRecitations,
} from '../services/quran-recitation-catalog.service.js';
import {
  getQuranSyncStatusHandler,
  startQuranSyncCheckHandler,
  startQuranSyncHandler,
} from '../controllers/quran-sync.controller.js';

const quranSyncAdminRoutes = Router();
quranSyncAdminRoutes.get('/quran-sync', getQuranSyncStatusHandler);
quranSyncAdminRoutes.post('/quran-sync/check', startQuranSyncCheckHandler);
quranSyncAdminRoutes.post('/quran-sync', startQuranSyncHandler);

quranSyncAdminRoutes.get(
  '/quran-sync/recitations',
  catchErrors(async (_req, res) => res.json(await getRecitationSyncStatus()))
);
quranSyncAdminRoutes.post(
  '/quran-sync/recitations/check',
  catchErrors(async (_req, res) => res.json(await checkRecitations()))
);
quranSyncAdminRoutes.post(
  '/quran-sync/recitations',
  catchErrors(async (_req, res) => res.json(await publishRecitations()))
);

export default quranSyncAdminRoutes;
