import type { Express, RequestHandler, Router } from 'express';
import { OK } from '@muminbook/server/constants/http';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import familyTreeRoutes from './features/family-tree/routes/family-tree.route.js';
import booksRoutes from './features/books/routes/books.route.js';
import { offlineBookRoutes } from './features/books/routes/offline-book.route.js';
import authenticate from './middleware/authenticate.js';
import { getUserId } from './utils/getUserId.js';
import { accountRateLimit } from './middleware/accountRateLimit.js';

export interface AppRouteContributions {
  auth: Router;
  user: Router;
  admin: Router;
  resources: Router;
  windows: Router;
  suhuf: Router;
  suhufCitations: Router;
  suhufAnnotations: Router;
  hadith: Router;
  loadProductLimits: RequestHandler;
}

export function registerRoutes(app: Express, routes: AppRouteContributions) {
  app.get('/', (_req, res) => {
    res.status(OK).json({ status: 'healthy' });
  });
  app.use('/auth', routes.auth);
  const resolveFeatureOwner = withRequestOwner(getUserId);
  app.use(
    '/admin',
    (_req, res, next) => {
      res.set('Cache-Control', 'private, no-store');
      next();
    },
    authenticate(true),
    accountRateLimit(
      20,
      60_000,
      (request) =>
        request.method === 'POST' && /^\/invitations\/?$/i.test(request.path)
    ),
    resolveFeatureOwner,
    routes.admin
  );
  app.use('/user', authenticate(), routes.loadProductLimits, routes.user);
  app.use('/family-tree', authenticate(), familyTreeRoutes);

  app.use(
    '/resources',
    authenticate(),
    accountRateLimit(
      20,
      60_000,
      (request) => request.method === 'POST' && /\/copy\/?$/i.test(request.path)
    ),
    accountRateLimit(
      100,
      60_000,
      (request) => request.method === 'POST' && request.path === '/'
    ),
    accountRateLimit(
      120,
      60_000,
      (request) =>
        request.method === 'GET' && /^\/search\/?$/i.test(request.path)
    ),
    routes.loadProductLimits,
    resolveFeatureOwner,
    routes.resources
  );
  app.use('/windows', authenticate(), routes.loadProductLimits, routes.windows);
  app.use(
    '/suhuf/citations',
    authenticate(),
    resolveFeatureOwner,
    routes.suhufCitations
  );
  app.use(
    '/suhuf/annotations',
    authenticate(),
    accountRateLimit(60, 60_000, (request) => request.method === 'POST'),
    resolveFeatureOwner,
    routes.suhufAnnotations
  );
  app.use(
    '/suhuf',
    authenticate(),
    routes.loadProductLimits,
    resolveFeatureOwner,
    routes.suhuf
  );

  // Released clients continue to use the former catalog and division paths.
  app.use('/books/offline', offlineBookRoutes(authenticate()));
  app.use('/books/hadith', authenticate(), routes.hadith);
  app.use('/books', authenticate(), booksRoutes);
}
