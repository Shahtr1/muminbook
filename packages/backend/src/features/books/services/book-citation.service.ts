import {
  bookPassageKey,
  documentCitationKey,
  isQuranReferenceAddress,
  isDocumentAddress,
  isHadithCollection,
  type HadithLanguage,
  type HadithSection,
  quranReferenceSource,
  type DocumentCitation,
  type DocumentCitationAddress,
  type QuranReferenceAddress,
} from '@muminbook/core';
import { resolveHadithCitation } from '@muminbook/suhuf-server';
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

type ResolvedCitation = {
  citation: DocumentCitation;
  uuid: number;
  title: string;
  relatedAddresses?: DocumentCitationAddress[];
  quotationText?: string;
  annotationSections?: Partial<Record<HadithSection, string>>;
};

function quranReference(ayah: {
  surahId: number;
  sno: number;
}): QuranReferenceAddress {
  return { kind: quranReferenceSource, surah: ayah.surahId, ayah: ayah.sno };
}

export async function resolveBookCitation(
  source: string,
  uuid: number,
  includeQuotation = false,
  language?: HadithLanguage
): Promise<ResolvedCitation | undefined> {
  if (!Number.isSafeInteger(uuid) || uuid < 1) return;
  if (isHadithCollection(source))
    return resolveHadithCitation(source, uuid, includeQuotation, language);
  if (source === quranReferenceSource) {
    const state = await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID)
      .select('generation')
      .lean();
    if (!state?.generation) return;
    const ayah = await SyncedQuranAyahModel.findOne({
      generation: { $eq: state.generation },
      uuid: { $eq: uuid },
    })
      .select('surahId sno')
      .lean();
    if (!ayah) return;
    const related = await Promise.all(
      [...editions.keys()].map((book) => resolveBookCitation(book, uuid))
    );
    return {
      citation: {
        address: quranReference(ayah),
        label: `Quran · ${ayah.surahId}:${ayah.sno}`,
      },
      uuid,
      title: 'Quran',
      relatedAddresses: related.flatMap((book) =>
        book ? [book.citation.address] : []
      ),
    };
  }
  const provider = editions.get(source);
  if (!provider) return;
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
          .select(includeQuotation ? 'uuid from to text' : 'uuid from to')
          .lean()
      : undefined;
  if (source === 'ibn-kathir' && !anchor) return;
  const start = anchor?.uuid ?? uuid;
  const ayah = await SyncedQuranAyahModel.findOne({
    generation: { $eq: quranState.generation },
    uuid: { $eq: start },
  })
    .select(
      includeQuotation && source === 'indopak'
        ? 'surahId sno ayah'
        : 'surahId sno'
    )
    .lean();
  if (!ayah) return;
  if (
    source === 'sahih' &&
    !includeQuotation &&
    !(await SyncedQuranTranslationModel.exists({
      ...edition,
      uuid: { $eq: uuid },
    }))
  )
    return;
  const translation =
    source === 'sahih' && includeQuotation
      ? await SyncedQuranTranslationModel.findOne({
          ...edition,
          uuid: { $eq: uuid },
        })
          .select('text')
          .lean()
      : undefined;
  if (source === 'sahih' && includeQuotation && !translation) return;
  const reference = anchor
    ? anchor.from === anchor.to
      ? anchor.from
      : `${anchor.from}–${anchor.to}`
    : `${ayah.surahId}:${ayah.sno}`;
  const referencedAyah =
    start === uuid
      ? ayah
      : await SyncedQuranAyahModel.findOne({
          generation: { $eq: quranState.generation },
          uuid: { $eq: uuid },
        })
          .select('surahId sno')
          .lean();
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
    relatedAddresses: referencedAyah ? [quranReference(referencedAyah)] : [],
    ...(includeQuotation
      ? {
          quotationText:
            source === 'ibn-kathir'
              ? anchor?.text
              : source === 'sahih'
                ? translation?.text
                : ayah.ayah,
        }
      : {}),
  };
}

export async function verifyBookCitation(address: DocumentCitationAddress) {
  if (isDocumentAddress(address)) return false;
  if (isQuranReferenceAddress(address)) {
    const state = await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID)
      .select('generation')
      .lean();
    return Boolean(
      state?.generation &&
      (await SyncedQuranAyahModel.exists({
        generation: { $eq: state.generation },
        surahId: { $eq: address.surah },
        sno: { $eq: address.ayah },
      }))
    );
  }
  const current = await resolveBookCitation(
    address.source,
    Number(address.passage),
    false,
    address.edition.startsWith('hadeethenc:ar:') ? 'ar' : undefined
  );
  return Boolean(
    current &&
    documentCitationKey(current.citation.address) === bookPassageKey(address)
  );
}
