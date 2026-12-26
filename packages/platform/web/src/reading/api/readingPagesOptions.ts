import { infiniteQueryOptions } from '@tanstack/react-query';
import {
  IBN_KATHIR_SOURCE,
  QURAN_AYAH_COUNT,
  QURAN_DIVISION_COUNTS,
  QuranDivisionType,
  type QuranStructure,
} from '@muminbook/core';
import type { QuranDivisionSelection, ReadingParams } from '../types';
import { getReading } from './reading.service';

const readingCategories = new Map([
  ['indopak', 'quran'],
  ['sahih', 'translation'],
  [IBN_KATHIR_SOURCE, 'tafsir'],
]);

export function isQuranReadingSource(source?: string) {
  return source !== undefined && readingCategories.has(source.toLowerCase());
}

export function getReadingPanelParams(
  source?: string,
  division?: QuranDivisionSelection,
  structure?: Pick<QuranStructure, 'ruku'>
) {
  const category = source && readingCategories.get(source.toLowerCase());
  if (!source || !category) return undefined;
  const divisionType = division?.divisionType ?? QuranDivisionType.Surah;
  const divisionNumber = division?.divisionNumber ?? 1;
  const validDivision =
    divisionType === QuranDivisionType.Ruku && structure
      ? structure.ruku.some(({ ruku }) => ruku === divisionNumber)
      : Number.isInteger(divisionNumber) &&
        divisionNumber >= 1 &&
        divisionNumber <= QURAN_DIVISION_COUNTS[divisionType];

  return {
    source,
    divisionType,
    divisionNumber: validDivision ? divisionNumber : 1,
    category,
    context: 'true' as const,
  };
}

export function readingPagesOptions({
  source,
  divisionType,
  divisionNumber,
  category,
  context,
  resumeUuid,
  pageReader,
}: {
  source: string;
  divisionType: string;
  divisionNumber: number;
  category: string;
  context?: 'true';
  resumeUuid?: number;
  pageReader?: { key: string; read: typeof getReading };
}) {
  const isTafsir = category === 'tafsir';
  const initialLimit = isTafsir ? 8 : 40;
  const forwardLimit = isTafsir ? 16 : 80;

  return infiniteQueryOptions({
    ...(pageReader ? { networkMode: 'always' as const } : {}),
    queryKey: [
      'reading-pages',
      source,
      divisionType,
      divisionNumber,
      category,
      initialLimit,
      forwardLimit,
      context,
      resumeUuid,
      ...(pageReader ? [pageReader.key] : []),
    ],
    initialPageParam: (resumeUuid
      ? { atUuid: resumeUuid }
      : { divisionType, divisionNumber }) as ReadingParams,
    queryFn: async ({ pageParam, signal }) => {
      const page = await (pageReader?.read ?? getReading)(
        source,
        {
          ...pageParam,
          category,
          limit: 'afterUuid' in pageParam ? forwardLimit : initialLimit,
          context,
        },
        signal
      );
      const first = page.data[0]?.uuid;
      const lastItem = page.data.at(-1);
      const last = isTafsir
        ? lastItem?.content?.tafsir?.endUuid
        : lastItem?.uuid;
      if (
        first === undefined ||
        (pageParam.afterUuid !== undefined &&
          first !== pageParam.afterUuid + 1) ||
        (pageParam.beforeUuid !== undefined &&
          last !== pageParam.beforeUuid - 1) ||
        (page.anchorUuid !== undefined &&
          (page.anchorUuid < first || page.anchorUuid > (last ?? 0))) ||
        !page.data.every(({ uuid, content }, index) => {
          if (!Number.isSafeInteger(uuid) || typeof content?.text !== 'string')
            return false;
          if (!isTafsir)
            return uuid === first + index && content.text.trim().length > 0;
          const coverage = content.tafsir;
          const previousEnd =
            index === 0
              ? first - 1
              : page.data[index - 1]?.content?.tafsir?.endUuid;
          return Boolean(
            coverage &&
            previousEnd !== undefined &&
            uuid === previousEnd + 1 &&
            Number.isSafeInteger(coverage.endUuid) &&
            coverage.endUuid >= uuid &&
            coverage.endUuid <= QURAN_AYAH_COUNT &&
            typeof coverage.from === 'string' &&
            typeof coverage.to === 'string' &&
            (coverage.passageId === undefined
              ? content.text === ''
              : Number.isSafeInteger(coverage.passageId) &&
                content.text.trim().length > 0)
          );
        }) ||
        (page.hasNext && page.nextCursor !== last) ||
        (page.hasPrevious && page.prevCursor !== first)
      ) {
        throw new Error('Book text is incomplete');
      }
      return page;
    },
    getNextPageParam: (lastPage): ReadingParams | undefined =>
      lastPage.hasNext && lastPage.nextCursor !== null
        ? { afterUuid: lastPage.nextCursor }
        : undefined,
    getPreviousPageParam: (firstPage): ReadingParams | undefined =>
      firstPage.hasPrevious && firstPage.prevCursor !== null
        ? { beforeUuid: firstPage.prevCursor }
        : undefined,
    staleTime: Infinity,
  });
}
