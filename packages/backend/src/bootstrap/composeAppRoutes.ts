import {
  createAdminRouter,
  refreshProductLimits,
} from '@muminbook/admin-server';
import {
  createResourceRouter,
  findDocumentBacklinks,
  getOwnedFileStates,
} from '@muminbook/explorer-server';
import {
  createAnnotationRouter,
  createCitationRouter,
  createHadithRouter,
  createSuhufRouter,
  deleteSuhuf,
  detachDeletedFiles,
  WindowType,
} from '@muminbook/suhuf-server';
import catchErrors from '@muminbook/server/utils/catchErrors';
import type { AppRouteContributions } from '../app.routes.js';
import { createAccountDownloadHandlers } from '../features/account/controllers/account-download.controller.js';
import { createUserRoutes } from '../features/account/routes/user.route.js';
import { withAccountStorageWrite } from '../features/account/services/account-storage-write.service.js';
import { getAppAnalytics } from '../features/account/services/account-analytics.service.js';
import {
  adminUsersQuerySchema,
  getAdminUser,
  listAdminUsers,
} from '../features/account/services/admin-users.service.js';
import { performAdminSupportAction } from '../features/account/services/admin-account-action.service.js';
import { changeAdminAccountState } from '../features/account/services/admin-account-state.service.js';
import {
  inviteAccount,
  listAccountInvitations,
} from '../features/auth/services/account-invitation.service.js';
import { createAuthRoutes } from '../features/auth/routes/auth.route.js';
import {
  resolveBookCitation,
  verifyBookCitation,
} from '../features/books/services/book-citation.service.js';
import { createSadaWindowRouter } from '../features/windows/routes/sada-window.route.js';
import { createWindowRouter } from '../features/windows/routes/window.route.js';
import { provisionExampleStudy } from '../integrations/suhuf/provisionExampleStudy.js';
import {
  createSuhufWindow,
  hasSuhufWindow,
} from '../integrations/suhuf/suhufWindows.js';
import { accountExportSections } from './accountData.js';

export function composeAppRoutes(): AppRouteContributions {
  const downloads = createAccountDownloadHandlers(accountExportSections);
  return {
    auth: createAuthRoutes(downloads.downloadDeactivatedAccount),
    user: createUserRoutes(downloads.downloadAccount),
    loadProductLimits: catchErrors(async (_req, _res, next) => {
      await refreshProductLimits();
      next();
    }),
    admin: createAdminRouter({
      getAppAnalytics: () => getAppAnalytics(),
      listUsers: (query) => listAdminUsers(adminUsersQuerySchema.parse(query)),
      getUser: getAdminUser,
      performSupportAction: performAdminSupportAction,
      changeAccountState: changeAdminAccountState,
      listInvitations: listAccountInvitations,
      inviteAccount,
    }),
    resources: createResourceRouter(
      detachDeletedFiles,
      verifyBookCitation,
      withAccountStorageWrite
    ),
    windows: createWindowRouter({
      contentHandlers: new Map([[WindowType.Suhuf, deleteSuhuf]]),
      provisionInitialWorkspace: provisionExampleStudy,
      appRoutes: [{ path: '/sada', router: createSadaWindowRouter() }],
    }),
    suhuf: createSuhufRouter(
      createSuhufWindow,
      getOwnedFileStates,
      hasSuhufWindow
    ),
    suhufCitations: createCitationRouter({
      resolvePassage: resolveBookCitation,
      findBacklinks: findDocumentBacklinks,
    }),
    suhufAnnotations: createAnnotationRouter(
      resolveBookCitation,
      withAccountStorageWrite
    ),
    hadith: createHadithRouter(),
  };
}
