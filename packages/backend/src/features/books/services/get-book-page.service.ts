import { IBN_KATHIR_SOURCE, QURAN_AYAH_COUNT } from '@muminbook/core';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  SERVICE_UNAVAILABLE,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  SyncedQuranTranslationModel,
  type SyncedQuranTranslation,
} from '../models/synced-quran-translation.model.js';
import {
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
} from '../models/quran-sync.model.js';
import type { BookPageQuery } from '../schemas/book-page.schema.js';
import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';

import { getTafsirPage } from './get-tafsir-page.service.js';

export const getBookPage = async (source: string, query: BookPageQuery) => {
  const {
    limit,
    category = source === IBN_KATHIR_SOURCE
      ? 'tafsir'
      : source === 'sahih'
        ? 'translation'
        : 'quran',
    divisionNumber,
    divisionType,
    afterUuid,
    beforeUuid,
    context,
    atUuid,
  } = query;
  const dataset = await requireActiveQuranDataset();
  const { structure, surahIds, juzIds } = dataset;

  const isArabicQuran = source === 'indopak' && category === 'quran';
  appAssert(
    isArabicQuran ||
      (source === 'sahih' && category === 'translation') ||
      (source === IBN_KATHIR_SOURCE && category === 'tafsir'),
    NOT_FOUND,
    'Reading edition not found'
  );

  let anchorUuid = atUuid;
  if (divisionType && divisionNumber !== undefined) {
    anchorUuid = structure.divisionStarts.get(
      `${divisionType}:${divisionNumber}`
    );
    appAssert(anchorUuid, NOT_FOUND, 'Reading division not found');
  }

  if (source === IBN_KATHIR_SOURCE)
    return getTafsirPage(query, dataset, anchorUuid);

  let startUuid = 1;
  let endUuid = limit;
  if (afterUuid !== undefined) {
    startUuid = Math.max(1, afterUuid + 1);
    endUuid = startUuid + limit - 1;
  } else if (beforeUuid !== undefined) {
    endUuid = beforeUuid - 1;
    startUuid = Math.max(1, Math.min(endUuid, QURAN_AYAH_COUNT) - limit + 1);
  } else if (anchorUuid !== undefined) {
    startUuid = context ? Math.max(1, anchorUuid - 12) : anchorUuid;
    endUuid = anchorUuid + limit - 1;
  }
  endUuid = Math.min(endUuid, QURAN_AYAH_COUNT);

  const ayat =
    startUuid <= endUuid ? structure.ayat.slice(startUuid - 1, endUuid) : [];
  if (!ayat.length) {
    return {
      data: [],
      nextCursor: null,
      prevCursor: null,
      hasNext: false,
      hasPrevious: false,
    };
  }

  const translations = isArabicQuran
    ? []
    : await readSahihPage(startUuid, endUuid);

  appAssert(
    ayat.length === endUuid - startUuid + 1 &&
      (isArabicQuran || translations.length === ayat.length),
    INTERNAL_SERVER_ERROR,
    'Book text is incomplete'
  );

  const data = ayat.map((ayah, index) => {
    const {
      uuid,
      sno,
      surahId,
      juzId,
      manzil,
      ruku,
      hizbQuarter,
      surahStart,
      sajda,
      ayah: text,
      words,
    } = ayah;
    const content = isArabicQuran
      ? {
          uuid,
          category,
          source,
          locale: 'ar',
          text,
          script: 'indopak-nastaleeq',
        }
      : translations[index] && {
          ...translations[index],
          category,
          source,
          locale: 'en',
        };
    appAssert(
      uuid === startUuid + index &&
        content?.uuid === uuid &&
        typeof content.text === 'string' &&
        content.text.trim().length > 0,
      INTERNAL_SERVER_ERROR,
      'Book text is incomplete'
    );

    return {
      _id: String(uuid),
      uuid,
      ayahNumber: sno,
      surahId: surahIds.get(surahId),
      juzId: juzIds.get(juzId),
      manzil,
      ruku,
      hizbQuarter,
      surahStart,
      sajda,
      content,
      ...(isArabicQuran && {
        words,
      }),
      ...(context && { passage: structure.passages[uuid - 1] }),
    };
  });

  return {
    data,
    ...(context && anchorUuid !== undefined && { anchorUuid }),
    nextCursor: endUuid,
    prevCursor: startUuid,
    hasNext: endUuid < QURAN_AYAH_COUNT,
    hasPrevious: startUuid > 1,
  };
};

async function readSahihPage(startUuid: number, endUuid: number) {
  const state = await QuranSyncStateModel.findById(SAHIH_SYNC_STATE_ID).lean();
  appAssert(
    state?.generation,
    SERVICE_UNAVAILABLE,
    'Saheeh International is unavailable'
  );
  return SyncedQuranTranslationModel.find({
    generation: { $eq: state.generation },
    uuid: { $gte: startUuid, $lte: endUuid },
  })
    .sort({ uuid: 1 })
    .select('uuid text footnotes -_id')
    .lean<Pick<SyncedQuranTranslation, 'uuid' | 'text' | 'footnotes'>[]>();
}
