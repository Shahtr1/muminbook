import type { Express } from 'express';
import { OK } from '@muminbook/server/constants/http';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import { resourceRoutes } from '@muminbook/explorer-server';
import {
  createSuhufRouter,
  deleteSuhuf,
  WindowType,
} from '@muminbook/suhuf-server';
import authRoutes from './features/auth/auth.route.js';
import userRoutes from './features/account/user.route.js';
import adminRoutes from './features/admin/admin.route.js';
import familyTreeRoutes from './features/family-tree/family-tree.route.js';
import readingRoutes from './features/reading/reading.route.js';
import surahRoutes from './features/reading/surah.route.js';
import juzRoutes from './features/reading/juz.route.js';
import type { WindowContentHandlers } from './features/windows/delete-window.service.js';
import WindowModel from './features/windows/window.model.js';
import { createWindowRouter } from './features/windows/window.route.js';
import authenticate from './middleware/authenticate.js';
import { getUserId } from './utils/getUserId.js';

// Register one content-deletion function per window type. The windows service
// looks it up and passes the ID of the workspace linked to the window.
const windowContentHandlers: WindowContentHandlers = new Map([
  [WindowType.Suhuf, deleteSuhuf],
]);

export function registerRoutes(app: Express) {
  app.get('/', (_req, res) => {
    res.status(OK).json({ status: 'healthy' });
  });
  app.use('/auth', authRoutes);
  app.use('/admin', authenticate(true), adminRoutes);
  app.use('/user', authenticate(), userRoutes);
  app.use('/family-tree', authenticate(), familyTreeRoutes);

  // Register the user lookup so route handlers can resolve the current user.
  const resolveFeatureOwner = withRequestOwner(getUserId);

  app.use('/resources', authenticate(), resolveFeatureOwner, resourceRoutes);
  app.use(
    '/windows',
    authenticate(),
    createWindowRouter(windowContentHandlers)
  );
  app.use(
    '/suhuf',
    authenticate(),
    resolveFeatureOwner,
    createSuhufRouter(async ({ userId, suhufId }) => {
      const window = await WindowModel.create({
        userId,
        type: WindowType.Suhuf,
        typeId: suhufId,
      });
      return window._id;
    })
  );

  app.use('/readings', authenticate(), readingRoutes);
  app.use('/surahs', authenticate(), surahRoutes);
  app.use('/juz', authenticate(), juzRoutes);
}
