import QuranModel from '../models/quran.model.js';
import { BookPageQuery } from '../schemas/book-page.schema.js';
import { QURAN_AYAH_COUNT } from '@muminbook/core';
import {
  bundledReadingEditions,
  getQuranDivisionStart,
  readBundledText,
} from './quran-source.js';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
} from '@muminbook/server/constants/http';

export const getBookPage = async (source: string, query: BookPageQuery) => {
  const {
    limit,
    category = source === 'sahih' ? 'translation' : 'quran',
    divisionNumber,
    divisionType,
    afterUuid,
    beforeUuid,
  } = query;

  let startUuid = 1;
  let endUuid = QURAN_AYAH_COUNT;
  let uuidCondition: Record<string, unknown> = {};
  let sortDirection: 1 | -1 = 1;

  // -------------------------------------------------
  // DIVISION ANCHOR → resolve start UUID
  // -------------------------------------------------

  if (
    divisionNumber !== undefined &&
    divisionType &&
    afterUuid === undefined &&
    beforeUuid === undefined
  ) {
    const firstAyah = getQuranDivisionStart(divisionType, divisionNumber);
    appAssert(firstAyah, NOT_FOUND, 'Reading division not found');
    startUuid = firstAyah;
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

    { $limit: limit },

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

  const results = await QuranModel.aggregate(pipeline);

  if (sortDirection === -1) {
    results.reverse();
  }

  const expectedCount = Math.max(0, Math.min(limit, endUuid - startUuid + 1));
  const edition = bundledReadingEditions.find(
    (entry) => entry.source === source && entry.category === category
  );
  const bundledText = edition && readBundledText(edition.folder);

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
    'Reading text is incomplete'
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
    data: results,
    nextCursor: last.uuid,
    prevCursor: first.uuid,
    hasNext: last.uuid < QURAN_AYAH_COUNT,
    hasPrevious: first.uuid > 1,
  };
};
