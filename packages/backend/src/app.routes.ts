import type { Express } from 'express';
import { OK } from '@muminbook/server/constants/http';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import { resourceRoutes } from '@muminbook/explorer-server';
import {
  createSuhufRouter,
  deleteSuhuf,
  WindowType,
} from '@muminbook/suhuf-server';
import authRoutes from './features/auth/routes/auth.route.js';
import userRoutes from './features/account/routes/user.route.js';
import adminRoutes from './features/admin/routes/admin.route.js';
import familyTreeRoutes from './features/family-tree/routes/family-tree.route.js';
import booksRoutes, {
  legacyJuzRoutes,
  legacySurahRoutes,
} from './features/books/routes/books.route.js';
import type { WindowContentHandlers } from './features/windows/services/delete-window.service.js';
import WindowModel from './features/windows/models/window.model.js';
import { createWindowRouter } from './features/windows/routes/window.route.js';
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
  app.use(
    '/admin',
    (_req, res, next) => {
      res.set('Cache-Control', 'private, no-store');
      next();
    },
    authenticate(true),
    adminRoutes
  );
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

  // Released clients continue to use the former catalog and division paths.
  app.use(['/books', '/readings'], authenticate(), booksRoutes);
  app.use('/surahs', authenticate(), legacySurahRoutes);
  app.use('/juz', authenticate(), legacyJuzRoutes);
}
