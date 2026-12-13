import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { log } from '../../../utils/log.js';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
} from '../models/quran-sync.model.js';
import { buildSyncedQuranDataset } from './build-synced-quran-dataset.service.js';
import {
  createQuranFoundationClient,
  QURAN_RECITATION_ID,
} from './quran-foundation.client.js';

type QuranFoundationClient = Awaited<
  ReturnType<typeof createQuranFoundationClient>
>;

export async function fetchQuranDataset(client: QuranFoundationClient) {
  const [core, recitation] = await Promise.all([
    client.snapshot('quran_core', 1),
    client.snapshot('recitations', QURAN_RECITATION_ID),
  ]);
  return buildSyncedQuranDataset(core, recitation);
}

async function readQuranChanges(
  client: QuranFoundationClient,
  previousToken?: string
) {
  const changes = await client.sync(previousToken);
  const [lastCoreResourceChange] = changes.mutations
    .filter(
      ({ resource_group, type }) =>
        resource_group === 'quran_core' && type.startsWith('RESOURCE_')
    )
    .slice(-1);

  return {
    ...changes,
    coreResourceChanged: Boolean(lastCoreResourceChange),
    withdrawn: lastCoreResourceChange?.type === 'RESOURCE_DELETE',
  };
}

export async function verifyQuranDataset(
  client: QuranFoundationClient,
  previousToken?: string
) {
  const { withdrawn } = await readQuranChanges(client, previousToken);
  if (withdrawn) return { withdrawn: true } as const;

  const { ayahs, invalidAudioSegments } = await fetchQuranDataset(client);
  return {
    withdrawn: false,
    ayahs: ayahs.length,
    invalidAudioSegments,
  } as const;
}

export async function syncQuran(client: QuranFoundationClient) {
  const previous =
    await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
  const { mutations, syncToken, bootstrap, coreResourceChanged, withdrawn } =
    await readQuranChanges(client, previous?.syncToken);
  // Refresh a whole validated generation when tracked resources change. The
  // checkpoint still skips snapshot downloads on ordinary no-change runs.
  const changed =
    bootstrap ||
    coreResourceChanged ||
    (Boolean(previous?.generation) && mutations.length > 0);
  let generation = previous?.generation;
  let downloaded;
  if (withdrawn) {
    generation = undefined;
  } else if (changed) {
    downloaded = await fetchQuranDataset(client);
    generation = randomUUID();
    try {
      await SyncedQuranAyahModel.insertMany(
        downloaded.ayahs.map((ayah) => ({ ...ayah, generation }))
      );
    } catch (error) {
      await SyncedQuranAyahModel.deleteMany({ generation });
      throw error;
    }
  }

  // A single compare-and-set publishes the rows and their checkpoint together,
  // without depending on a MongoDB replica set or restarting the reader.
  const update = await QuranSyncStateModel.updateOne(
    {
      _id: QURAN_SYNC_STATE_ID,
      revision: previous ? { $eq: previous.revision } : { $exists: false },
    },
    {
      $set: {
        syncToken,
        revision: randomUUID(),
        syncedAt: new Date(),
        ...(generation && { generation }),
      },
      ...(!generation && { $unset: { generation: 1 } }),
    },
    { upsert: !previous }
  ).catch((error: unknown) => {
    // Concurrent first runs can both reach the manifest upsert.
    if (
      !previous &&
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      return undefined;
    }
    throw error;
  });
  if (!update?.matchedCount && !update?.upsertedCount) {
    if (downloaded) await SyncedQuranAyahModel.deleteMany({ generation });
    throw new Error('Another Quran sync finished first. Run the sync again.');
  }

  if (previous?.generation && previous.generation !== generation) {
    // Give requests that read the old generation time to finish.
    await SyncedQuranAyahModel.updateMany(
      { generation: previous.generation },
      { $set: { expiresAt: new Date(Date.now() + 5 * 60_000) } }
    ).catch(() => log.error('Could not expire the previous Quran generation.'));
  }

  return {
    changed,
    withdrawn,
    ayahs: downloaded?.ayahs.length,
    invalidAudioSegments: downloaded?.invalidAudioSegments ?? 0,
  };
}
