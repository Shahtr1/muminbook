import { z } from 'zod';
import { supportedQuranRecitationStyle } from '@muminbook/core';
import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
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

function supportedRecording({
  id,
  name,
  style,
}: {
  id: string;
  name: string;
  style: string | null;
}) {
  return (
    !name?.trim().toLowerCase().endsWith(' streaming') &&
    Boolean(supportedQuranRecitationStyle(style, id))
  );
}

export async function requireRecitationCatalog() {
  const catalog = await readCatalog();
  appAssert(
    catalog?.sets && catalog.syncedAt,
    SERVICE_UNAVAILABLE,
    'The Quran recitation catalog is unavailable.'
  );
  return {
    sets: catalog.sets.filter(supportedRecording),
    syncedAt: catalog.syncedAt,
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
  const sets = entries
    .map(({ id, name, style, qirat, beta }) => ({
      id: String(id),
      name,
      style: style.name,
      qiraat: qirat.name,
      beta,
    }))
    .filter(supportedRecording);
  if (!sets.length)
    throw new Error('Quran Foundation returned no supported chapter reciters.');
  return sets;
}

export async function refreshRecitationsIfDue() {
  const now = new Date();
  const previous = await readCatalog();
  if (
    previous?.syncedAt &&
    now.getTime() - previous.syncedAt.getTime() < week &&
    previous.sets?.every(supportedRecording)
  ) {
    log.info('The chapter recitation catalog is current.');
    return;
  }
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
