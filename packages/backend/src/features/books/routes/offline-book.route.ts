import { Router, type RequestHandler } from 'express';
import {
  getOfflineBookPageHandler,
  getOfflineBookRevisionHandler,
} from '../controllers/offline-book.controller.js';
import { getSurahHandler } from '../controllers/quran-divisions.controller.js';

export function offlineBookRoutes(authenticate: RequestHandler) {
  const router = Router();
  const requireSessionForOtherBooks: RequestHandler = (req, res, next) => {
    const source = req.params.source;
    if (source === 'indopak' || source === 'sahih') return next();
    return authenticate(req, res, next);
  };
  router.get('/surahs', getSurahHandler);
  router.get(
    '/:source/revision',
    requireSessionForOtherBooks,
    getOfflineBookRevisionHandler
  );
  router.get(
    '/:source/page',
    requireSessionForOtherBooks,
    getOfflineBookPageHandler
  );
  return router;
}
