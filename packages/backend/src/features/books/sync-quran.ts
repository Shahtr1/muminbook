import '../../config/loadEnv.js';
import mongoose from 'mongoose';
import { log } from '../../utils/log.js';
import {
  retryQuranImportStep,
  runQuranImportJob,
} from './services/quran-import-job.service.js';
import { withQuranImportLease } from './services/quran-import-lease.service.js';
import { createQuranFoundationClient } from './services/quran-foundation.client.js';
import {
  syncQuran,
  verifyQuranDataset,
} from './services/sync-quran.service.js';

import {
  syncSahih,
  verifySahihDataset,
} from './services/sync-sahih.service.js';

async function main() {
  const {
    QF_CLIENT_ID,
    QF_CLIENT_SECRET,
    QF_SCOPE = 'content',
    MONGO_URI,
  } = process.env;
  if (!QF_CLIENT_ID || !QF_CLIENT_SECRET) {
    throw new Error('Set QF_CLIENT_ID and QF_CLIENT_SECRET for Quran sync.');
  }
  const checkOnly = process.argv.includes('--check');
  const createClient = () =>
    createQuranFoundationClient(QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE);

  if (process.argv.includes('--all')) {
    if (checkOnly || process.argv.includes('--sahih'))
      throw new Error('--all cannot be combined with --check or --sahih.');
    if (!MONGO_URI) throw new Error('Set MONGO_URI for the Quran import job.');
    try {
      await retryQuranImportStep('MongoDB connection', () =>
        mongoose.connect(MONGO_URI)
      );
      await runQuranImportJob(createClient);
    } finally {
      await mongoose.disconnect();
    }
    return;
  }

  const client = await createClient();

  if (process.argv.includes('--sahih')) {
    if (!MONGO_URI)
      throw new Error('Set MONGO_URI for Saheeh International sync.');
    await mongoose.connect(MONGO_URI);
    try {
      const result = checkOnly
        ? await verifySahihDataset(client)
        : await withQuranImportLease(() => syncSahih(client));
      if (result.withdrawn) {
        log.info('Quran Foundation withdrew Saheeh International.');
      } else if (result.ayat) {
        log.success(
          `${checkOnly ? 'Verified' : 'Published'} ${result.ayat} Saheeh International ayat.`
        );
      } else {
        log.info('Saheeh International is current.');
      }
    } finally {
      await mongoose.disconnect();
    }
    return;
  }

  if (checkOnly) {
    const verification = await verifyQuranDataset(client);
    if (verification.withdrawn) {
      log.info('Quran Foundation withdrew the Quran dataset.');
    } else {
      log.info(`Verified ${verification.ayat} Quran ayat.`);
    }
    return;
  }

  if (!MONGO_URI) throw new Error('Set MONGO_URI for Quran sync.');
  try {
    await mongoose.connect(MONGO_URI);
    const result = await withQuranImportLease(() => syncQuran(client));
    if (result.withdrawn)
      log.info('Quran Foundation withdrew the Quran dataset.');
    else if (result.changed) {
      log.success(`Published ${result.ayat} Quran ayat.`);
    } else log.info('Quran data is current.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  log.error(error instanceof Error ? error.message : 'Quran sync failed.');
  process.exitCode = 1;
});
