// VERY IMPORTANT: load env first
import './config/loadEnv.js';

import connectToDatabase from './config/db.js';
import { ensureWorkspaceFileOwnershipIndex } from '@muminbook/suhuf-server';
import { NODE_ENV, PORT } from './constants/env.js';
import app from './app.js';
import { log } from './utils/log.js';

import initDefaultRBAC from './features/auth/seed/initDefaultRBAC.js';
import initFamilyTree from './features/family-tree/seed/initFamilyTree.js';
import initBooks from './features/books/seed/initBooks.js';
import initQuranCatalogs from './features/books/seed/initQuranCatalogs.js';
import { initQuranDashboard } from './features/books/seed/initQuranDashboard.js';
import { startAccountDeletionCleanup } from './features/account/services/account-deletion.service.js';
import { purgeAccountData } from './bootstrap/accountData.js';

const initServer = async () => {
  await connectToDatabase();
  await ensureWorkspaceFileOwnershipIndex();

  startAccountDeletionCleanup(purgeAccountData);

  await initBooks();
  await initQuranCatalogs();
  await initQuranDashboard();

  app.listen(Number(PORT), '0.0.0.0', async (error) => {
    if (error) throw error;

    log.success(
      `Server is running on port ${PORT} in ${NODE_ENV} environment.`
    );

    await initDefaultRBAC();
    await initFamilyTree();
  });
};

initServer();
