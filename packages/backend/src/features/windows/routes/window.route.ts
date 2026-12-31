import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { interactiveRateLimitOptions } from '@muminbook/server/interactiveRateLimit';
import { recordAppUsageHandler } from '../controllers/app-usage.controller.js';
import {
  createDeleteWindowHandler,
  createGetWindowsHandler,
} from '../controllers/window.controller.js';
import type { WindowContentHandlers } from '../services/delete-window.service.js';

export function createWindowRouter({
  contentHandlers,
  provisionInitialWorkspace,
  appRoutes,
}: {
  contentHandlers: WindowContentHandlers;
  provisionInitialWorkspace: Parameters<typeof createGetWindowsHandler>[0];
  appRoutes: readonly { path: string; router: Router }[];
}) {
  const router = Router();
  router.use(rateLimit(interactiveRateLimitOptions));

  router.get('/', createGetWindowsHandler(provisionInitialWorkspace));
  router.post('/usage', recordAppUsageHandler);
  for (const app of appRoutes) router.use(app.path, app.router);
  router.delete('/:id', createDeleteWindowHandler(contentHandlers));

  return router;
}
