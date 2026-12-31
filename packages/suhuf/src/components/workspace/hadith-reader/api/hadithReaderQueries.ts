import { type HadithCollection, type HadithEntry } from '@muminbook/core';
import API from '@muminbook/web/transport';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import type {
  HadithListCursor,
  HadithListFilters,
  HadithListPage,
} from '../hadithReaderTypes';

export function hadithListOptions({
  source,
  search,
  grade,
  order,
}: HadithListFilters) {
  return infiniteQueryOptions({
    queryKey: ['hadith-list', source, search, grade, order],
    staleTime: 60_000,
    initialPageParam: undefined as HadithListCursor | undefined,
    getNextPageParam: (page: HadithListPage): HadithListCursor | undefined =>
      page.next && (page.nextGrade || page.nextReference)
        ? {
            id: page.next,
            grade: page.nextGrade ?? undefined,
            reference: page.nextReference ?? undefined,
          }
        : undefined,
    queryFn: ({ signal, pageParam }) => {
      const query = new URLSearchParams({
        order,
        includeSourceEntries: 'true',
      });
      if (search) query.set('search', search);
      if (grade !== 'all') query.set('grade', grade);
      if (pageParam) {
        query.set('after', String(pageParam.id));
        if (pageParam.grade) query.set('afterGrade', pageParam.grade);
        if (pageParam.reference) query.set('afterRef', pageParam.reference);
      }
      return API.get<HadithListPage>(`/books/hadith/${source}?${query}`, {
        signal,
      });
    },
  });
}

export function hadithEntryOptions(
  source: HadithCollection,
  entryId: number | undefined
) {
  return queryOptions({
    queryKey: ['hadith-entry', source, entryId],
    queryFn: ({ signal }) =>
      API.get<HadithEntry>(`/books/hadith/${source}/${entryId}`, { signal }),
    enabled: entryId !== undefined,
  });
}
