import appAssert from '@muminbook/server/utils/appAssert';
import type { Express } from 'express';
import { NOT_FOUND, OK } from '@muminbook/server/constants/http';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import {
  createResourceRouter,
  findDocumentBacklinks,
  getOwnedFileStates,
} from '@muminbook/explorer-server';
import {
  createSuhufRouter,
  createCitationRouter,
  createAnnotationRouter,
  createHadithRouter,
  completeSuhufOpening,
  detachDeletedFiles,
  deleteSuhuf,
  WindowType,
} from '@muminbook/suhuf-server';
import authRoutes from './features/auth/routes/auth.route.js';
import userRoutes from './features/account/routes/user.route.js';
import {
  createAdminRouter,
  refreshProductLimits,
} from '@muminbook/admin-server';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { getAppAnalytics } from './features/account/services/account-analytics.service.js';
import {
  adminUsersQuerySchema,
  getAdminUser,
  listAdminUsers,
} from './features/account/services/admin-users.service.js';
import { performAdminSupportAction } from './features/account/services/admin-account-action.service.js';
import { changeAdminAccountState } from './features/account/services/admin-account-state.service.js';
import {
  inviteAccount,
  listAccountInvitations,
} from './features/auth/services/account-invitation.service.js';
import familyTreeRoutes from './features/family-tree/routes/family-tree.route.js';
import booksRoutes from './features/books/routes/books.route.js';
import { offlineBookRoutes } from './features/books/routes/offline-book.route.js';
import {
  resolveBookCitation,
  verifyBookCitation,
} from './features/books/services/book-citation.service.js';
import type { WindowContentHandlers } from './features/windows/services/delete-window.service.js';
import WindowModel from './features/windows/models/window.model.js';
import { getSadaWindow } from './features/windows/services/sada-window.service.js';
import {
  assertWindowSlot,
  withWindowOpening,
} from './features/windows/services/window-limit.service.js';
import { createWindowRouter } from './features/windows/routes/window.route.js';
import authenticate from './middleware/authenticate.js';
import { getUserId } from './utils/getUserId.js';
import { withAccountStorageWrite } from './features/account/services/account-storage-write.service.js';
import { accountRateLimit } from './middleware/accountRateLimit.js';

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
  const resolveFeatureOwner = withRequestOwner(getUserId);
  const loadProductLimits = catchErrors(async (_req, _res, next) => {
    await refreshProductLimits();
    next();
  });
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
    createAdminRouter({
      getAppAnalytics: () => getAppAnalytics(),
      listUsers: (query) => listAdminUsers(adminUsersQuerySchema.parse(query)),
      getUser: getAdminUser,
      performSupportAction: performAdminSupportAction,
      changeAccountState: changeAdminAccountState,
      listInvitations: listAccountInvitations,
      inviteAccount,
    })
  );
  app.use('/user', authenticate(), loadProductLimits, userRoutes);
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
    loadProductLimits,
    resolveFeatureOwner,
    createResourceRouter(
      detachDeletedFiles,
      verifyBookCitation,
      withAccountStorageWrite
    )
  );
  app.use(
    '/windows',
    authenticate(),
    loadProductLimits,
    createWindowRouter(windowContentHandlers)
  );
  app.use(
    '/suhuf/citations',
    authenticate(),
    resolveFeatureOwner,
    createCitationRouter({
      resolvePassage: resolveBookCitation,
      findBacklinks: findDocumentBacklinks,
    })
  );
  app.use(
    '/suhuf/annotations',
    authenticate(),
    accountRateLimit(60, 60_000, (request) => request.method === 'POST'),
    resolveFeatureOwner,
    createAnnotationRouter(resolveBookCitation, withAccountStorageWrite)
  );
  app.use(
    '/suhuf',
    authenticate(),
    loadProductLimits,
    resolveFeatureOwner,
    createSuhufRouter(
      async ({ userId, suhufId }) => {
        return withWindowOpening(userId, async () => {
          await assertWindowSlot(userId, (await getSadaWindow(userId)).open);
          const window = await WindowModel.create({
            userId,
            type: WindowType.Suhuf,
            typeId: suhufId,
          });
          if (
            !(await completeSuhufOpening(userId, suhufId).catch(
              async (error: unknown) => {
                await WindowModel.deleteOne({
                  _id: { $eq: window._id },
                  userId: { $eq: userId },
                });
                throw error;
              }
            ))
          ) {
            await WindowModel.deleteOne({
              _id: { $eq: window._id },
              userId: { $eq: userId },
            });
            appAssert(
              false,
              NOT_FOUND,
              'The Suhuf was closed while opening. Try again.'
            );
          }
          return window._id;
        });
      },
      getOwnedFileStates,
      async (userId, suhufId) =>
        Boolean(
          await WindowModel.exists({
            userId: { $eq: userId },
            typeId: { $eq: suhufId },
            type: WindowType.Suhuf,
          })
        )
    )
  );

  // Released clients continue to use the former catalog and division paths.
  app.use('/books/offline', offlineBookRoutes(authenticate()));
  app.use('/books/hadith', authenticate(), createHadithRouter());
  app.use('/books', authenticate(), booksRoutes);
}
