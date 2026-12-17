// VERY IMPORTANT: load env first
import './config/loadEnv.js';

import connectToDatabase from './config/db.js';
import { NODE_ENV, PORT } from './constants/env.js';
import app from './app.js';
import { log } from './utils/log.js';

import initDefaultRBAC from './features/auth/seed/initDefaultRBAC.js';
import initFamilyTree from './features/family-tree/seed/initFamilyTree.js';
import initBooks from './features/books/seed/initBooks.js';
import initContentLayer from './features/books/seed/initContentLayer.js';
import initQuranCatalogs from './features/books/seed/initQuranCatalogs.js';
import { startRecitationCatalogRefresh } from './features/books/services/quran-recitation-catalog.service.js';
import { ensureQuranImported } from './features/books/services/sync-quran.service.js';
import { bundledReadingEditions } from './features/books/services/quran-source.js';
import { startAccountDeletionCleanup } from './features/account/services/account-deletion.service.js';

const initServer = async () => {
  await connectToDatabase();

  startAccountDeletionCleanup();

  await initBooks();
  await initQuranCatalogs();

  await Promise.all(
    bundledReadingEditions.map((edition) => initContentLayer(edition))
  );

  startRecitationCatalogRefresh();
  void ensureQuranImported().catch((error: unknown) => {
    log.error('Initial Quran Foundation import failed.', error);
  });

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
