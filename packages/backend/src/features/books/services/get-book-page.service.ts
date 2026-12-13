import QuranModel from '../models/quran.model.js';
import { BookPageQuery } from '../schemas/book-page.schema.js';
import { QURAN_AYAH_COUNT } from '@muminbook/core';
import {
  bundledReadingEditions,
  getQuranDivisionStart,
  getQuranPassage,
  readBundledText,
} from './quran-source.js';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
} from '@muminbook/server/constants/http';
import { getActiveQuranDataset } from './get-active-quran-dataset.service.js';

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
  const activeArabic = source === 'uthmani' && category === 'quran';
  const active =
    activeArabic || (source === 'sahih' && category === 'translation')
      ? await getActiveQuranDataset()
      : undefined;

  let startUuid = 1;
  let endUuid = QURAN_AYAH_COUNT;
  let uuidCondition: Record<string, unknown> = {};
  let sortDirection: 1 | -1 = 1;
  let pageLimit = limit;
  let anchorUuid = atUuid;

  // -------------------------------------------------
  // DIVISION ANCHOR → resolve start UUID
  // -------------------------------------------------

  if (
    divisionNumber !== undefined &&
    divisionType &&
    afterUuid === undefined &&
    beforeUuid === undefined
  ) {
    anchorUuid = getQuranDivisionStart(
      divisionType,
      divisionNumber,
      !!context,
      active?.structure
    );
    appAssert(anchorUuid, NOT_FOUND, 'Reading division not found');
  }
  if (anchorUuid !== undefined) {
    startUuid = context ? Math.max(1, anchorUuid - 12) : anchorUuid;
    pageLimit += anchorUuid - startUuid;
    uuidCondition = { uuid: { $gte: startUuid } };
  }

  // -------------------------------------------------
  // CURSOR
  // -------------------------------------------------

  if (afterUuid !== undefined) {
    uuidCondition = { uuid: { $gt: afterUuid } };
    startUuid = Math.max(1, afterUuid + 1);
  }

  if (beforeUuid !== undefined) {
    uuidCondition = { uuid: { $lt: beforeUuid } };
    sortDirection = -1;
    endUuid = Math.min(beforeUuid - 1, QURAN_AYAH_COUNT);
    startUuid = Math.max(1, endUuid - limit + 1);
  }

  // -------------------------------------------------
  // AGGREGATION PIPELINE
  // -------------------------------------------------

  const pipeline: any[] = [
    { $match: uuidCondition },

    { $sort: { uuid: sortDirection } },

    { $limit: pageLimit },

    {
      $lookup: {
        from: 'quran_content',
        let: { localUuid: '$uuid' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$uuid', '$$localUuid'] },
                  { $eq: ['$category', category] },
                  { $eq: ['$source', source] },
                ],
              },
            },
          },
        ],
        as: 'content',
      },
    },

    {
      $addFields: {
        content: { $arrayElemAt: ['$content', 0] },
      },
    },
  ];

  const rows = await QuranModel.aggregate(pipeline);
  const results = active
    ? rows.map((row) => {
        const ayah = active.structure.ayahs[row.uuid - 1];
        if (!ayah) return row;
        const {
          ayah: text,
          audioUrl,
          audioRecitationId,
          audioSegments,
          words,
          manzil,
          ruku,
          hizbQuarter,
          sajda,
        } = ayah;
        return {
          ...row,
          juzId: active.juzIds.get(ayah.juzId),
          manzil,
          ruku,
          hizbQuarter,
          sajda,
          ...(activeArabic && {
            content: {
              ...row.content,
              text,
              script: 'indopak-nastaleeq',
            },
            words,
            ...(audioUrl && { audioUrl, audioRecitationId, audioSegments }),
          }),
        };
      })
    : rows;

  if (sortDirection === -1) {
    results.reverse();
  }

  const expectedCount = Math.max(
    0,
    Math.min(pageLimit, endUuid - startUuid + 1)
  );
  const edition = bundledReadingEditions.find(
    (entry) => entry.source === source && entry.category === category
  );
  const bundledText =
    edition && !(active && activeArabic) && readBundledText(edition.folder);

  appAssert(
    results.length === expectedCount &&
      results.every(
        ({ uuid, content }, index) =>
          uuid === startUuid + index &&
          typeof content?.text === 'string' &&
          content.text.trim().length > 0 &&
          (!bundledText || content.text === bundledText.get(uuid)?.ayah)
      ),
    INTERNAL_SERVER_ERROR,
    'Book text is incomplete'
  );

  if (results.length === 0) {
    return {
      data: [],
      nextCursor: null,
      prevCursor: null,
      hasNext: false,
      hasPrevious: false,
    };
  }

  const first = results[0];
  const last = results[results.length - 1];

  return {
    data: context
      ? results.map((ayah) => ({
          ...ayah,
          passage: active
            ? active.structure.passages[ayah.uuid - 1]
            : getQuranPassage(ayah.uuid),
        }))
      : results,
    ...(context && anchorUuid !== undefined && { anchorUuid }),
    nextCursor: last.uuid,
    prevCursor: first.uuid,
    hasNext: last.uuid < QURAN_AYAH_COUNT,
    hasPrevious: first.uuid > 1,
  };
};
