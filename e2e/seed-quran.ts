import '../packages/backend/src/config/loadEnv.js';
import mongoose from 'mongoose';
import { quranAyat } from '../packages/backend/src/features/books/__tests__/fixtures/quran-ayat.js';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
} from '../packages/backend/src/features/books/models/quran-sync.model.js';

const uri = process.env.MONGO_URI && new URL(process.env.MONGO_URI);
if (
  process.env.NODE_ENV !== 'test' ||
  !uri ||
  uri.protocol !== 'mongodb:' ||
  !['localhost', '127.0.0.1', '[::1]'].includes(uri.hostname) ||
  uri.pathname !== '/muminbook_test'
) {
  throw new Error(
    'The Quran E2E fixture requires a local muminbook_test database.'
  );
}

await mongoose.connect(uri.href);
try {
  if (!(await QuranSyncStateModel.exists({ _id: QURAN_SYNC_STATE_ID }))) {
    const generation = 'playwright-fixture';
    await SyncedQuranAyahModel.bulkWrite(
      quranAyat.map((ayah) => ({
        updateOne: {
          filter: { generation, uuid: ayah.uuid },
          update: {
            $set: {
              ...ayah,
              generation,
              words: [{ position: 1, text: ayah.ayah, char_type_name: 'word' }],
            },
          },
          upsert: true,
        },
      }))
    );
    await QuranSyncStateModel.create({
      _id: QURAN_SYNC_STATE_ID,
      generation,
      revision: generation,
      syncToken: generation,
      syncedAt: new Date(),
    });
  }
} finally {
  await mongoose.disconnect();
}
