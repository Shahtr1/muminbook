import { infiniteQueryOptions } from '@tanstack/react-query';
import { QuranDivisionType } from '@muminbook/core';
import type { QuranDivisionSelection, ReadingParams } from '../types';
import { getReading } from './reading.service';

const readingCategories = new Map([
  ['uthmani', 'quran'],
  ['sahih', 'translation'],
]);

export function getReadingPanelParams(
  source?: string,
  division?: QuranDivisionSelection
) {
  const category = source && readingCategories.get(source.toLowerCase());
  if (!source || !category) return undefined;

  return {
    source,
    divisionType: division?.divisionType ?? QuranDivisionType.Surah,
    divisionNumber: division?.divisionNumber ?? 1,
    category,
  };
}

export function readingPagesOptions({
  source,
  divisionType,
  divisionNumber,
  category,
}: {
  source: string;
  divisionType: string;
  divisionNumber: number;
  category: string;
}) {
  const limit = 40;

  return infiniteQueryOptions({
    queryKey: [
      'reading-pages',
      source,
      divisionType,
      divisionNumber,
      category,
      limit,
    ],
    initialPageParam: { divisionType, divisionNumber } as ReadingParams,
    queryFn: async ({ pageParam, signal }) => {
      const page = await getReading(
        source,
        { ...pageParam, category, limit },
        signal
      );
      const first = page.data[0]?.uuid;
      const last = page.data.at(-1)?.uuid;
      if (
        first === undefined ||
        (pageParam.afterUuid !== undefined &&
          first !== pageParam.afterUuid + 1) ||
        !page.data.every(
          ({ uuid, content }, index) =>
            Number.isSafeInteger(uuid) &&
            uuid === first + index &&
            typeof content?.text === 'string' &&
            content.text.trim().length > 0
        ) ||
        (page.hasNext && page.nextCursor !== last)
      ) {
        throw new Error('Reading text is incomplete');
      }
      return page;
    },
    getNextPageParam: (lastPage): ReadingParams | undefined =>
      lastPage.hasNext && lastPage.nextCursor !== null
        ? { afterUuid: lastPage.nextCursor }
        : undefined,
    staleTime: Infinity,
  });
}
