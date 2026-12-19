import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { QURAN_AYAH_COUNT } from '@muminbook/core';
import { log } from '../../../utils/log.js';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
  type SyncedQuranAyah,
  type SyncedTranslationMetadata,
} from '../models/quran-sync.model.js';
import { buildSyncedQuranDataset } from './build-synced-quran-dataset.service.js';
import type { createQuranFoundationClient } from './quran-foundation.client.js';

export type QuranFoundationClient = Pick<
  Awaited<ReturnType<typeof createQuranFoundationClient>>,
  'sync' | 'snapshot'
>;

export async function fetchQuranDataset(client: QuranFoundationClient) {
  return buildSyncedQuranDataset(await client.snapshot('quran_core', 1));
}

export async function readQuranChanges(
  client: QuranFoundationClient,
  previousToken?: string,
  group: 'quran_core' | 'translations' | 'tafsirs' = 'quran_core'
) {
  const changes = await client.sync(previousToken);
  const [lastCoreResourceChange] = changes.mutations
    .filter(
      ({ resource_group, type }) =>
        resource_group === group && type.startsWith('RESOURCE_')
    )
    .slice(-1);

  return {
    ...changes,
    coreResourceChanged: Boolean(lastCoreResourceChange),
    withdrawn:
      lastCoreResourceChange?.type === 'RESOURCE_DELETE' ||
      (group === 'tafsirs' && changes.bootstrap && !lastCoreResourceChange),
  };
}

export async function verifyQuranDataset(
  client: QuranFoundationClient,
  previousToken?: string
) {
  const { withdrawn } = await readQuranChanges(client, previousToken);
  if (withdrawn) return { withdrawn: true } as const;

  const { ayat } = await fetchQuranDataset(client);
  return {
    withdrawn: false,
    ayat: ayat.length,
  } as const;
}

export async function syncQuran(client: QuranFoundationClient) {
  return syncQuranEdition(client, {
    stateId: QURAN_SYNC_STATE_ID,
    group: 'quran_core',
    fetch: () => fetchQuranDataset(client),
    count: (generation) => SyncedQuranAyahModel.countDocuments({ generation }),
    insert: (generation, ayat: SyncedQuranAyah[]) =>
      SyncedQuranAyahModel.insertMany(
        ayat.map((ayah) => ({ ...ayah, generation }))
      ),
    remove: (generation) => SyncedQuranAyahModel.deleteMany({ generation }),
    expire: (generation, expiresAt) =>
      SyncedQuranAyahModel.updateMany({ generation }, { $set: { expiresAt } }),
  });
}

export async function syncQuranEdition<Ayah>(
  client: QuranFoundationClient,
  edition: {
    stateId: string;
    group: 'quran_core' | 'translations' | 'tafsirs';
    fetch: () => Promise<{
      ayat: Ayah[];
      translation?: SyncedTranslationMetadata;
    }>;
    count: (generation: string) => PromiseLike<number>;
    insert: (generation: string, ayat: Ayah[]) => PromiseLike<unknown>;
    remove: (generation: string) => PromiseLike<unknown>;
    expire: (generation: string, expiresAt: Date) => PromiseLike<unknown>;
  }
) {
  const previous = await QuranSyncStateModel.findById(edition.stateId).lean();
  const replaceIncomplete =
    previous?.generation &&
    (await edition.count(previous.generation)) !==
      (edition.group === 'tafsirs' ? previous.rowCount : QURAN_AYAH_COUNT);
  const { mutations, syncToken, bootstrap, coreResourceChanged, withdrawn } =
    await readQuranChanges(
      client,
      replaceIncomplete ? undefined : previous?.syncToken,
      edition.group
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
    downloaded = await edition.fetch();
    generation = randomUUID();
    try {
      await edition.insert(generation, downloaded.ayat);
    } catch (error) {
      await edition.remove(generation);
      throw error;
    }
  }

  // A single compare-and-set publishes the rows and their checkpoint together,
  // without depending on a MongoDB replica set or restarting the reader.
  const update = await QuranSyncStateModel.updateOne(
    {
      _id: edition.stateId,
      revision: previous ? { $eq: previous.revision } : { $exists: false },
    },
    {
      $set: {
        syncToken,
        revision: randomUUID(),
        syncedAt: new Date(),
        ...(generation && { generation }),
        ...(downloaded?.translation && { translation: downloaded.translation }),
        ...(downloaded &&
          edition.group === 'tafsirs' && { rowCount: downloaded.ayat.length }),
      },
      ...(!generation && {
        $unset: {
          generation: 1,
          ...(edition.group === 'translations' && { translation: 1 }),
          ...(edition.group === 'tafsirs' && { rowCount: 1 }),
        },
      }),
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
    if (downloaded && generation) await edition.remove(generation);
    throw new Error('Another Quran sync finished first. Run the sync again.');
  }

  if (previous?.generation && previous.generation !== generation) {
    // Give requests that read the old generation time to finish.
    try {
      await edition.expire(
        previous.generation,
        new Date(Date.now() + 5 * 60_000)
      );
    } catch {
      log.error('Could not expire the previous Quran generation.');
    }
  }

  return {
    changed,
    withdrawn,
    hasActiveEdition: Boolean(generation),
    ayat: downloaded?.ayat.length,
  };
}
