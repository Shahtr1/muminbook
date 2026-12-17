import mongoose from 'mongoose';
import { z } from 'zod';
import { QURAN_AYAH_COUNT, type TranslationFootnote } from '@muminbook/core';
import { log } from '../../../utils/log.js';
import {
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
} from '../models/quran-sync.model.js';
import {
  SyncedQuranTranslationModel,
  type SyncedQuranTranslation,
} from '../models/synced-quran-translation.model.js';
import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';
import {
  createQuranFoundationClient,
  SAHIH_RESOURCE_FILTER,
  SAHIH_RESOURCE_ID,
} from './quran-foundation.client.js';
import {
  readQuranChanges,
  syncQuranEdition,
  type QuranFoundationClient,
} from './sync-quran.service.js';

const nonblank = z.string().refine((value) => value.trim().length > 0);
const translationRow = z.object({
  resource_content_id: z.literal(SAHIH_RESOURCE_ID),
  verse_id: z.number().int().positive(),
  verse_key: z.string(),
  text: nonblank,
  foot_notes: z.array(
    z.object({ id: z.number().int().positive(), text: nonblank })
  ),
});
const translationCatalog = z.object({
  translations: z.array(z.object({ id: z.number() }).passthrough()),
});
const translationMetadata = z.object({ name: nonblank, author_name: nonblank });
const markerPattern = /<sup foot_note="?([0-9]+)"?>([0-9]+)<\/sup>/g;

export function buildSahihDataset(
  records: unknown[],
  canonical: readonly { uuid: number; surahId: number; sno: number }[]
) {
  const ayatById = new Map<number, SyncedQuranTranslation>();
  const expected = new Map(
    canonical.map(({ uuid, surahId, sno }) => [uuid, `${surahId}:${sno}`])
  );
  for (const record of records) {
    const {
      verse_id: uuid,
      verse_key,
      text: sourceText,
      foot_notes,
    } = translationRow.parse(record);
    if (expected.get(uuid) !== verse_key || ayatById.has(uuid)) {
      throw new Error(
        `Unexpected or duplicate Saheeh International ayah ${verse_key}.`
      );
    }

    const notes = new Map(foot_notes.map(({ id, text }) => [id, text]));
    const footnotes: TranslationFootnote[] = [];
    let text = '';
    let start = 0;
    for (const match of sourceText.matchAll(markerPattern)) {
      const [markup, idValue, marker] = match;
      const id = Number(idValue);
      const note = notes.get(id);
      if (note === undefined)
        throw new Error(`Missing footnote ${id} at ${verse_key}.`);
      text += sourceText.slice(start, match.index);
      footnotes.push({ id, text: note, marker, offset: text.length });
      notes.delete(id);
      start = match.index + markup.length;
    }
    text += sourceText.slice(start);
    if (
      !text.trim() ||
      text.includes('<sup') ||
      notes.size ||
      footnotes.length !== foot_notes.length
    ) {
      throw new Error(
        `Incomplete Saheeh International text or footnotes at ${verse_key}.`
      );
    }
    ayatById.set(uuid, { uuid, text, sourceText, footnotes });
  }
  return canonical.map(({ uuid }) => {
    const ayah = ayatById.get(uuid);
    if (!ayah) throw new Error(`Missing Saheeh International ayah ${uuid}.`);
    return ayah;
  });
}

type SahihClient = Awaited<ReturnType<typeof createQuranFoundationClient>>;

function sahihChanges(client: SahihClient): QuranFoundationClient {
  return {
    sync: (token) => client.sync(token, SAHIH_RESOURCE_FILTER),
    snapshot: client.snapshot,
  };
}

async function fetchSahihDataset(client: SahihClient) {
  const [quran, snapshot, catalog] = await Promise.all([
    requireActiveQuranDataset(),
    client.snapshot('translations', SAHIH_RESOURCE_ID),
    client.translationResources(),
  ]);
  const entry = translationMetadata.parse(
    translationCatalog
      .parse(catalog)
      .translations.find(({ id }) => id === SAHIH_RESOURCE_ID)
  );
  return {
    ayat: buildSahihDataset(snapshot, quran.structure.ayat),
    translation: { label: entry.name, author: entry.author_name },
  };
}

export async function verifySahihDataset(
  client: SahihClient,
  previousToken?: string
) {
  const { withdrawn } = await readQuranChanges(
    sahihChanges(client),
    previousToken,
    'translations'
  );
  if (withdrawn) return { withdrawn: true } as const;
  const { ayat } = await fetchSahihDataset(client);
  return { withdrawn: false, ayat: ayat.length } as const;
}

export async function syncSahih(client: SahihClient) {
  const state = await QuranSyncStateModel.findById(SAHIH_SYNC_STATE_ID).lean();
  const incomplete =
    state?.generation &&
    (await SyncedQuranTranslationModel.countDocuments({
      generation: { $eq: state.generation },
    })) !== QURAN_AYAH_COUNT;
  const result = await syncQuranEdition(
    sahihChanges(client),
    {
      stateId: SAHIH_SYNC_STATE_ID,
      group: 'translations',
      fetch: () => fetchSahihDataset(client),
      insert: (generation, ayat) =>
        SyncedQuranTranslationModel.insertMany(
          ayat.map((ayah) => ({ ...ayah, generation }))
        ),
      remove: (generation) =>
        SyncedQuranTranslationModel.deleteMany({ generation }),
      expire: (generation, expiresAt) =>
        SyncedQuranTranslationModel.updateMany(
          { generation },
          { $set: { expiresAt } }
        ),
    },
    incomplete ? state.generation : undefined
  );
  // Remove only the superseded bundled edition after a successful sync.
  await mongoose.connection.collection('quran_content').deleteMany({
    category: 'translation',
    source: 'sahih',
  });
  return result;
}

export function startSahihRefresh() {
  const { QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE = 'content' } = process.env;
  if (!QF_CLIENT_ID || !QF_CLIENT_SECRET) return;

  let running = false;
  const refresh = async () => {
    if (running) return;
    running = true;
    try {
      const state =
        await QuranSyncStateModel.findById(SAHIH_SYNC_STATE_ID).lean();
      if (state && Date.now() - state.syncedAt.getTime() < 24 * 60 * 60_000)
        return;
      const client = await createQuranFoundationClient(
        QF_CLIENT_ID,
        QF_CLIENT_SECRET,
        QF_SCOPE
      );
      await syncSahih(client);
    } catch (error) {
      log.error('Saheeh International sync failed.', error);
    } finally {
      running = false;
    }
  };
  void refresh();
  setInterval(() => void refresh(), 60 * 60_000).unref();
}
