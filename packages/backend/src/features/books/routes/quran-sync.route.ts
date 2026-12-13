import { Router } from 'express';
import {
  getQuranSyncStatusHandler,
  startQuranSyncCheckHandler,
  startQuranSyncHandler,
} from '../controllers/quran-sync.controller.js';

const quranSyncAdminRoutes = Router();
quranSyncAdminRoutes.get('/quran-sync', getQuranSyncStatusHandler);
quranSyncAdminRoutes.post('/quran-sync/check', startQuranSyncCheckHandler);
quranSyncAdminRoutes.post('/quran-sync', startQuranSyncHandler);

export default quranSyncAdminRoutes;
