import '../packages/backend/src/config/loadEnv.js';
import mongoose from 'mongoose';
import { quranAyat } from '../packages/backend/src/features/books/__tests__/fixtures/quran-ayat.js';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
  SyncedQuranAyahModel,
} from '../packages/backend/src/features/books/models/quran-sync.model.js';
import { SyncedQuranTranslationModel } from '../packages/backend/src/features/books/models/synced-quran-translation.model.js';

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
  if (!(await QuranSyncStateModel.exists({ _id: SAHIH_SYNC_STATE_ID }))) {
    const generation = 'playwright-fixture';
    await SyncedQuranTranslationModel.bulkWrite(
      quranAyat.map(({ uuid }) => {
        const text = `Translation fixture for ayah ${uuid}.`;
        return {
          updateOne: {
            filter: { generation, uuid },
            update: {
              $set: {
                uuid,
                generation,
                text,
                sourceText:
                  uuid === 1 ? `${text}<sup foot_note=1>1</sup>` : text,
                footnotes:
                  uuid === 1
                    ? [
                        {
                          id: 1,
                          text: 'Translator footnote fixture.',
                          marker: '1',
                          offset: text.length,
                        },
                      ]
                    : [],
              },
            },
            upsert: true,
          },
        };
      })
    );
    await QuranSyncStateModel.create({
      _id: SAHIH_SYNC_STATE_ID,
      generation,
      revision: generation,
      syncToken: generation,
      syncedAt: new Date(),
      translation: {
        label: 'Saheeh International',
        author: 'Saheeh International',
      },
    });
  }
} finally {
  await mongoose.disconnect();
}
