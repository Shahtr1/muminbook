import { Router } from 'express';
import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  checkRecitations,
  getRecitationSyncStatus,
  publishRecitations,
} from '../services/quran-recitation-catalog.service.js';
import {
  quranSyncHandlers,
  sahihSyncHandlers,
} from '../controllers/quran-sync.controller.js';

const quranSyncAdminRoutes = Router();
quranSyncAdminRoutes.get('/quran-sync', quranSyncHandlers.status);
quranSyncAdminRoutes.post('/quran-sync/check', quranSyncHandlers.check);
quranSyncAdminRoutes.post('/quran-sync', quranSyncHandlers.publish);
quranSyncAdminRoutes.get('/quran-sync/sahih', sahihSyncHandlers.status);
quranSyncAdminRoutes.post('/quran-sync/sahih/check', sahihSyncHandlers.check);
quranSyncAdminRoutes.post('/quran-sync/sahih', sahihSyncHandlers.publish);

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
