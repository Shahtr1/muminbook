import '../../config/loadEnv.js';
import mongoose from 'mongoose';
import { log } from '../../utils/log.js';
import { createQuranFoundationClient } from './services/quran-foundation.client.js';
import {
  syncQuran,
  verifyQuranDataset,
} from './services/sync-quran.service.js';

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
  const client = await createQuranFoundationClient(
    QF_CLIENT_ID,
    QF_CLIENT_SECRET,
    QF_SCOPE
  );

  if (checkOnly) {
    const verification = await verifyQuranDataset(client);
    if (verification.withdrawn) {
      log.info('Quran Foundation withdrew the Quran dataset.');
    } else {
      log.info(
        `Verified ${verification.ayahs} Quran ayahs. Skipped ${verification.invalidAudioSegments} invalid audio timing segments.`
      );
    }
    return;
  }

  if (!MONGO_URI) throw new Error('Set MONGO_URI for Quran sync.');
  try {
    await mongoose.connect(MONGO_URI);
    const result = await syncQuran(client);
    if (result.withdrawn)
      log.info('Quran Foundation withdrew the Quran dataset.');
    else if (result.changed) {
      log.success(
        `Published ${result.ayahs} Quran ayahs. Skipped ${result.invalidAudioSegments} invalid audio timing segments.`
      );
    } else log.info('Quran data is current.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  log.error(error instanceof Error ? error.message : 'Quran sync failed.');
  process.exitCode = 1;
});
