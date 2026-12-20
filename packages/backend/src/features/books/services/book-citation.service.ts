import { bookPassageKey, type BookPassageAddress } from '@muminbook/core';
import BookModel from '../models/book.model.js';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
  SyncedQuranAyahModel,
} from '../models/quran-sync.model.js';
import { SyncedQuranTranslationModel } from '../models/synced-quran-translation.model.js';
import { SyncedTafsirModel } from '../models/synced-tafsir.model.js';

const editions = new Map([
  [
    'indopak',
    { state: QURAN_SYNC_STATE_ID, group: 'quran_core', kind: 'ayah' },
  ],
  [
    'sahih',
    { state: SAHIH_SYNC_STATE_ID, group: 'translations', kind: 'ayah' },
  ],
  [
    'ibn-kathir',
    { state: IBN_KATHIR_SYNC_STATE_ID, group: 'tafsirs', kind: 'commentary' },
  ],
]);

export async function resolveBookCitation(source: string, uuid: number) {
  const provider = editions.get(source);
  if (!provider || !Number.isSafeInteger(uuid) || uuid < 1) return;
  const [book, state] = await Promise.all([
    BookModel.findOne({ uuid: { $eq: source } })
      .select('label sourceMetadata')
      .lean(),
    QuranSyncStateModel.findById(provider.state).select('generation').lean(),
  ]);
  const metadata = book?.sourceMetadata;
  const generation = state?.generation;
  if (
    !book ||
    !metadata ||
    metadata.provider !== 'quran-foundation' ||
    metadata.resourceGroup !== provider.group ||
    !generation
  )
    return;

  const edition = { generation: { $eq: generation } };
  const quranState =
    source === 'indopak'
      ? state
      : await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID)
          .select('generation')
          .lean();
  if (!quranState?.generation) return;
  const anchor =
    source === 'ibn-kathir'
      ? await SyncedTafsirModel.findOne({
          ...edition,
          uuid: { $lte: uuid },
          endUuid: { $gte: uuid },
        })
          .sort({ uuid: -1 })
          .select('uuid from to')
          .lean()
      : undefined;
  if (source === 'ibn-kathir' && !anchor) return;
  const start = anchor?.uuid ?? uuid;
  const ayah = await SyncedQuranAyahModel.findOne({
    generation: { $eq: quranState.generation },
    uuid: { $eq: start },
  })
    .select('surahId sno')
    .lean();
  if (!ayah) return;
  if (
    source === 'sahih' &&
    !(await SyncedQuranTranslationModel.exists({
      ...edition,
      uuid: { $eq: uuid },
    }))
  )
    return;
  const reference = anchor
    ? anchor.from === anchor.to
      ? anchor.from
      : `${anchor.from}–${anchor.to}`
    : `${ayah.surahId}:${ayah.sno}`;
  return {
    citation: {
      address: {
        source,
        edition: `${metadata.provider}:${metadata.resourceGroup}:${metadata.resourceId}:${generation}`,
        kind: provider.kind,
        passage: String(start),
      },
      label: `${book.label} · ${reference}`.slice(0, 300),
    },
    uuid: start,
    title: book.label,
  };
}

export async function verifyBookCitation(address: BookPassageAddress) {
  const current = await resolveBookCitation(
    address.source,
    Number(address.passage)
  );
  return Boolean(
    current &&
    bookPassageKey(current.citation.address) === bookPassageKey(address)
  );
}
