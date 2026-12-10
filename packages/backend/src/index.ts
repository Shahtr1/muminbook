// VERY IMPORTANT: load env first
import './config/loadEnv.js';

import connectToDatabase from './config/db.js';
import { NODE_ENV, PORT } from './constants/env.js';
import app from './app.js';
import { log } from './utils/log.js';

import initDefaultRBAC from './features/auth/seed/initDefaultRBAC.js';
import initFamilyTree from './features/family-tree/seed/initFamilyTree.js';
import initReadings from './features/reading/seed/initReadings.js';
import initContentLayer from './features/reading/seed/initContentLayer.js';
import initQuran from './features/reading/seed/initQuran.js';

const initServer = async () => {
  await connectToDatabase();
  await initReadings();

  app.listen(Number(PORT), '0.0.0.0', async (error) => {
    if (error) throw error;

    log.success(
      `Server is running on port ${PORT} in ${NODE_ENV} environment.`
    );

    await initDefaultRBAC();
    await initFamilyTree();
    await initQuran();

    await initContentLayer({
      folder: 'json/quran',
      category: 'quran',
      source: 'uthmani',
      locale: 'ar',
    });

    await initContentLayer({
      folder: 'json/sahih-international',
      category: 'translation',
      source: 'sahih',
      locale: 'en',
      parseFootnotes: true,
    });
  });
};

initServer();
