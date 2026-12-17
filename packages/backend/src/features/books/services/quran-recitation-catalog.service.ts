import { z } from 'zod';
import {
  SERVICE_UNAVAILABLE,
  CONFLICT,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import { log } from '../../../utils/log.js';
import { QuranRecitationCatalogModel } from '../models/quran-recitation-catalog.model.js';
import { createQuranFoundationClient } from './quran-foundation.client.js';

const source = 'quran-foundation';
const week = 7 * 24 * 60 * 60_000;
const reciters = z.object({
  reciters: z
    .array(
      z.object({
        id: z.number().int().positive().max(999_999_999_999_999),
        name: z.string().trim().min(1),
        style: z.object({ name: z.string().nullable() }),
        qirat: z.object({ name: z.string().nullable() }),
        beta: z.boolean(),
      })
    )
    .min(1),
});

const readCatalog = () => QuranRecitationCatalogModel.findById(source).lean();

export async function requireRecitationCatalog() {
  const catalog = await readCatalog();
  appAssert(
    catalog?.sets && catalog.syncedAt,
    SERVICE_UNAVAILABLE,
    'The Quran recitation catalog is unavailable.'
  );
  return { sets: catalog.sets, syncedAt: catalog.syncedAt };
}

export async function getRecitationSyncStatus() {
  const catalog = await readCatalog();
  return {
    configured: Boolean(
      process.env.QF_CLIENT_ID && process.env.QF_CLIENT_SECRET
    ),
    syncedAt: catalog?.syncedAt ?? null,
    count: catalog?.sets?.length ?? 0,
    checkedCount: catalog?.checked?.length ?? null,
    due: !catalog?.syncedAt || Date.now() - catalog.syncedAt.getTime() >= week,
  };
}

async function fetchCatalog() {
  const { QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE = 'content' } = process.env;
  appAssert(
    QF_CLIENT_ID && QF_CLIENT_SECRET,
    SERVICE_UNAVAILABLE,
    'Set the Quran Foundation credentials on the backend.'
  );
  const client = await createQuranFoundationClient(
    QF_CLIENT_ID,
    QF_CLIENT_SECRET,
    QF_SCOPE
  );
  const { reciters: entries } = reciters.parse(await client.chapterReciters());
  if (new Set(entries.map(({ id }) => id)).size !== entries.length)
    throw new Error('Quran Foundation returned duplicate chapter reciters.');
  return entries.map(({ id, name, style, qirat, beta }) => ({
    id: String(id),
    name,
    style: style.name,
    qiraat: qirat.name,
    beta,
  }));
}

export async function checkRecitations() {
  const checkedAt = new Date();
  const checked = await fetchCatalog();
  await QuranRecitationCatalogModel.updateOne(
    { _id: source },
    { $set: { checked, checkedAt } },
    { upsert: true }
  );
  return getRecitationSyncStatus();
}

export async function publishRecitations() {
  const catalog = await readCatalog();
  appAssert(
    catalog?.checked && catalog.checkedAt,
    CONFLICT,
    'Check the chapter reciters before syncing.'
  );
  const result = await QuranRecitationCatalogModel.updateOne(
    { _id: source, checkedAt: { $eq: catalog.checkedAt } },
    {
      $set: { sets: catalog.checked, syncedAt: new Date() },
      $unset: { checked: 1, checkedAt: 1 },
    }
  );
  appAssert(
    result.modifiedCount,
    CONFLICT,
    'The reciter check changed. Try again.'
  );
  return getRecitationSyncStatus();
}

export async function refreshRecitationsIfDue() {
  if (!process.env.QF_CLIENT_ID || !process.env.QF_CLIENT_SECRET) return;
  const now = new Date();
  const previous = await readCatalog();
  if (previous?.syncedAt && now.getTime() - previous.syncedAt.getTime() < week)
    return;
  const sets = await fetchCatalog();
  try {
    const published = await QuranRecitationCatalogModel.updateOne(
      {
        _id: source,
        syncedAt: previous?.syncedAt
          ? { $eq: previous.syncedAt }
          : { $exists: false },
      },
      { $set: { sets, syncedAt: now }, $unset: { checked: 1, checkedAt: 1 } },
      { upsert: !previous }
    );
    if (published.modifiedCount || published.upsertedCount)
      log.success(`Synced ${sets.length} Quran chapter recording sets.`);
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 11000))
      throw error;
  }
}

export function startRecitationCatalogRefresh() {
  const run = () =>
    void refreshRecitationsIfDue().catch((error: unknown) =>
      log.error('Quran recitation catalog refresh failed.', error)
    );
  run();
  setInterval(run, 60 * 60_000).unref();
}
