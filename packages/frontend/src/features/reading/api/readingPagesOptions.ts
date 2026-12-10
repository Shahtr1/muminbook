import { infiniteQueryOptions } from '@tanstack/react-query';
import { QuranDivisionType } from '@muminbook/shared';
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
    queryFn: ({ pageParam, signal }) =>
      getReading(source, { ...pageParam, category, limit }, signal),
    getNextPageParam: (
      lastPage,
      _pages,
      lastParam
    ): ReadingParams | undefined =>
      lastPage.hasNext &&
      lastPage.nextCursor !== null &&
      lastPage.nextCursor > (lastParam.afterUuid ?? -Infinity)
        ? { afterUuid: lastPage.nextCursor }
        : undefined,
    staleTime: Infinity,
  });
}
