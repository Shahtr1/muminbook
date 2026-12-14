import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { QURAN_AYAH_COUNT } from '@muminbook/core';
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

type QuranFoundationClient = Pick<
  Awaited<ReturnType<typeof createQuranFoundationClient>>,
  'sync' | 'snapshot'
>;

export async function fetchQuranDataset(client: QuranFoundationClient) {
  const [core, recitation] = await Promise.all([
    client.snapshot('quran_core', 1),
    client.snapshot('recitations', QURAN_RECITATION_ID),
  ]);
  return buildSyncedQuranDataset(core, recitation);
}

export async function ensureQuranImported() {
  const state = await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
  if (state) {
    // A checkpoint without a generation records an upstream withdrawal.
    if (!state.generation) return;
    const count = await SyncedQuranAyahModel.countDocuments({
      generation: { $eq: state.generation },
    });
    if (count === QURAN_AYAH_COUNT) return;
  }

  const { QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE = 'content' } = process.env;
  if (!QF_CLIENT_ID || !QF_CLIENT_SECRET) {
    log.info(
      'Set Quran Foundation credentials to import the Quran on startup.'
    );
    return;
  }

  const client = await createQuranFoundationClient(
    QF_CLIENT_ID,
    QF_CLIENT_SECRET,
    QF_SCOPE
  );
  const result = await syncQuran(client, state?.generation);
  if (result.ayat) log.success(`Imported ${result.ayat} Quran ayat.`);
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

  const { ayat, invalidAudioSegments } = await fetchQuranDataset(client);
  return {
    withdrawn: false,
    ayat: ayat.length,
    invalidAudioSegments,
  } as const;
}

export async function syncQuran(
  client: QuranFoundationClient,
  incompleteGeneration?: string
) {
  const previous =
    await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
  const replaceIncomplete =
    incompleteGeneration !== undefined &&
    incompleteGeneration === previous?.generation;
  const { mutations, syncToken, bootstrap, coreResourceChanged, withdrawn } =
    await readQuranChanges(
      client,
      replaceIncomplete ? undefined : previous?.syncToken
    );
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
        downloaded.ayat.map((ayah) => ({ ...ayah, generation }))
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
    ayat: downloaded?.ayat.length,
    invalidAudioSegments: downloaded?.invalidAudioSegments ?? 0,
  };
}
