import { QURAN_AYAH_COUNT } from '@muminbook/core';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import QuranContentModel from '../models/quran-content.model.js';
import type { BookPageQuery } from '../schemas/book-page.schema.js';
import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';
import { bundledReadingEditions, readBundledText } from './quran-source.js';

export const getBookPage = async (source: string, query: BookPageQuery) => {
  const {
    limit,
    category = source === 'sahih' ? 'translation' : 'quran',
    divisionNumber,
    divisionType,
    afterUuid,
    beforeUuid,
    context,
    atUuid,
  } = query;
  const { structure, surahIds, juzIds } = await requireActiveQuranDataset();

  let anchorUuid = atUuid;
  if (divisionType && divisionNumber !== undefined) {
    anchorUuid = structure.divisionStarts.get(
      `${divisionType}:${divisionNumber}`
    );
    appAssert(anchorUuid, NOT_FOUND, 'Reading division not found');
  }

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

  const isArabicQuran = source === 'uthmani' && category === 'quran';
  const storedContent = isArabicQuran
    ? []
    : await QuranContentModel.find({
        uuid: { $gte: startUuid, $lte: endUuid },
        source: { $eq: source },
        category: { $eq: category },
      })
        .sort({ uuid: 1 })
        .lean({ flattenMaps: true });
  const edition = bundledReadingEditions.find(
    (entry) => entry.source === source && entry.category === category
  );
  const bundledText = edition && readBundledText(edition.folder);

  appAssert(
    ayat.length === endUuid - startUuid + 1 &&
      (isArabicQuran || storedContent.length === ayat.length),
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
      audioUrl,
      audioRecitationId,
      audioSegments,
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
      : storedContent[index];
    appAssert(
      uuid === startUuid + index &&
        content?.uuid === uuid &&
        typeof content.text === 'string' &&
        content.text.trim().length > 0 &&
        (!bundledText || content.text === bundledText.get(uuid)?.ayah),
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
        ...(audioUrl && { audioUrl, audioRecitationId, audioSegments }),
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
