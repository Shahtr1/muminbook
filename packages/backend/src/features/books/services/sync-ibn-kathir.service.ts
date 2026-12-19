import { IBN_KATHIR_RESOURCE_ID } from '@muminbook/core';
import { z } from 'zod';
import { IBN_KATHIR_SYNC_STATE_ID } from '../models/quran-sync.model.js';
import {
  SyncedTafsirModel,
  type TafsirSection,
} from '../models/synced-tafsir.model.js';
import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';
import { IBN_KATHIR_RESOURCE_FILTER } from './quran-foundation.client.js';
import {
  readQuranChanges,
  syncQuranEdition,
  type QuranFoundationClient,
} from './sync-quran.service.js';

const id = z.number().int().positive();
const rowSchema = z.object({
  id,
  resource_content_id: z.literal(IBN_KATHIR_RESOURCE_ID),
  verse_id: id,
  verse_key: z.string(),
  start_verse_id: id.nullish(),
  end_verse_id: id.nullish(),
  group_verse_key_from: z.string().nullish(),
  group_verse_key_to: z.string().nullish(),
  group_verses_count: id.nullish(),
  text: z.string().nullable(),
});

export function buildIbnKathirDataset(
  records: unknown[],
  canonical: readonly { uuid: number; surahId: number; sno: number }[]
) {
  const keys = new Map(
    canonical.map(({ uuid, surahId, sno }) => [uuid, `${surahId}:${sno}`])
  );
  const supplied = new Set<number>();
  const passageIds = new Set<number>();
  const passages: TafsirSection[] = [];
  for (const record of records) {
    const row = rowSchema.parse(record);
    if (
      supplied.has(row.verse_id) ||
      passageIds.has(row.id) ||
      keys.get(row.verse_id) !== row.verse_key
    ) {
      throw new Error(
        `Invalid or duplicate Ibn Kathir row at ${row.verse_key}.`
      );
    }
    supplied.add(row.verse_id);
    passageIds.add(row.id);
    if (!row.text?.trim()) continue;

    const uuid = row.start_verse_id;
    const endUuid = row.end_verse_id;
    const from = row.group_verse_key_from;
    const to = row.group_verse_key_to;
    if (
      !uuid ||
      !endUuid ||
      !from ||
      !to ||
      keys.get(uuid) !== from ||
      keys.get(endUuid) !== to ||
      uuid > row.verse_id ||
      endUuid < row.verse_id ||
      row.group_verses_count !== endUuid - uuid + 1
    ) {
      throw new Error(`Invalid Ibn Kathir coverage at ${row.verse_key}.`);
    }
    passages.push({
      uuid,
      endUuid,
      from,
      to,
      passageId: row.id,
      text: row.text,
    });
  }
  // This edition supplies a row for each ayah, including empty rows.
  if (supplied.size !== keys.size || !passages.length) {
    throw new Error('The Ibn Kathir snapshot is incomplete.');
  }

  const sections: TafsirSection[] = [];
  const addGap = (uuid: number, endUuid: number) => {
    if (uuid < endUuid)
      sections.push({
        uuid,
        endUuid: endUuid - 1,
        from: keys.get(uuid)!,
        to: keys.get(endUuid - 1)!,
        text: '',
      });
  };
  let next = 1;
  for (const passage of passages.sort((a, b) => a.uuid - b.uuid)) {
    if (passage.uuid < next)
      throw new Error(`Overlapping Ibn Kathir coverage at ${passage.from}.`);
    addGap(next, passage.uuid);
    sections.push(passage);
    next = passage.endUuid + 1;
  }
  addGap(next, canonical.length + 1);
  return sections;
}

function tafsirClient(client: QuranFoundationClient): QuranFoundationClient {
  return {
    sync: (token) => client.sync(token, IBN_KATHIR_RESOURCE_FILTER),
    snapshot: client.snapshot,
  };
}

async function fetchIbnKathir(client: QuranFoundationClient) {
  const [quran, records] = await Promise.all([
    requireActiveQuranDataset(),
    client.snapshot('tafsirs', IBN_KATHIR_RESOURCE_ID),
  ]);
  return { ayat: buildIbnKathirDataset(records, quran.structure.ayat) };
}

export async function verifyIbnKathir(client: QuranFoundationClient) {
  const { withdrawn } = await readQuranChanges(
    tafsirClient(client),
    undefined,
    'tafsirs'
  );
  if (withdrawn) return { withdrawn: true } as const;
  const { ayat } = await fetchIbnKathir(client);
  return { withdrawn: false, ayat: ayat.length } as const;
}

export function syncIbnKathir(client: QuranFoundationClient) {
  return syncQuranEdition(tafsirClient(client), {
    stateId: IBN_KATHIR_SYNC_STATE_ID,
    group: 'tafsirs',
    fetch: () => fetchIbnKathir(client),
    count: (generation) => SyncedTafsirModel.countDocuments({ generation }),
    insert: (generation, sections) =>
      SyncedTafsirModel.insertMany(
        sections.map((section) => ({ ...section, generation }))
      ),
    remove: (generation) => SyncedTafsirModel.deleteMany({ generation }),
    expire: (generation, expiresAt) =>
      SyncedTafsirModel.updateMany({ generation }, { $set: { expiresAt } }),
  });
}
