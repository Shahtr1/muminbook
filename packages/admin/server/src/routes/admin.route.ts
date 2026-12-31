import { Router } from 'express';
import {
  getProductConfigHandler,
  updateProductConfigHandler,
} from '../controllers/product-config.controller.js';
import { createGetAppAnalytics } from '../controllers/app-analytics.controller.js';
import { createAdminInvitationHandlers } from '../controllers/admin-invitations.controller.js';
import { createAdminUserHandlers } from '../controllers/admin.controller.js';
import { getSuhufPerformance } from '../controllers/suhuf-performance.controller.js';
import {
  getSadaPerformance,
  getSuhufPlaybackPerformance,
} from '../controllers/sada-performance.controller.js';
import type { AdminOperations } from '../types.js';

export function createAdminRouter(operations: AdminOperations) {
  const router = Router();
  router.get('/config', getProductConfigHandler);
  router.patch('/config', updateProductConfigHandler);
  const invitations = createAdminInvitationHandlers(operations);
  const users = createAdminUserHandlers(operations);
  router.get(
    '/superboard/analytics',
    createGetAppAnalytics(operations.getAppAnalytics)
  );
  router.get('/superboard/performance', getSuhufPerformance);
  router.get('/superboard/performance/sada', getSadaPerformance);
  router.get(
    '/superboard/performance/suhuf-playback',
    getSuhufPlaybackPerformance
  );
  router.get('/invitations', invitations.list);
  router.post('/invitations', invitations.invite);
  router.get('/users', users.list);
  router.get('/users/:id', users.get);
  router.get('/users/:id/audit', users.audit);
  router.post('/users/:id/actions/:action', users.supportAction);
  router.post('/users/:id/state/:action', users.accountState);
  return router;
}
