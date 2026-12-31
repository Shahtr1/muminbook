import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { defaultQuranRecordingSetId } from '@muminbook/core';
import { quranRecitationCatalog } from '@muminbook/web/reading/api/quranRecitations';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
} from '../services/suhuf.service';
import { defaultQuranDivisionColors } from '../quranDivisionColors';

import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';

export function useQuranReadingPreferences() {
  const { suhuf } = useSuhufWorkspaceContext();
  const queryKey = ['suhuf', suhuf._id, 'quran-reading-preferences'];
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => getQuranReadingPreferences(suhuf._id),
    retry: false,
    staleTime: 60_000,
  });
  const catalog = useQuery(quranRecitationCatalog);
  const sets = catalog.data ?? [];
  const recordingSet =
    sets.find(({ id }) => id === query.data?.recordingSetId) ??
    sets.find(({ id }) => id === defaultQuranRecordingSetId) ??
    sets[0];
  const save = useMutation({
    mutationKey: queryKey,
    scope: { id: `suhuf-quran-reading-preferences:${suhuf._id}` },
    mutationFn: (
      preferences: Parameters<typeof saveQuranReadingPreferences>[1]
    ) => saveQuranReadingPreferences(suhuf._id, preferences),
    onSuccess: async (preferences) => {
      await client.cancelQueries({ queryKey, exact: true });
      client.setQueryData(queryKey, preferences);
    },
  });
  const colors = useMemo(() => {
    const { juz, manzil, hizb, ruku } = {
      ...defaultQuranDivisionColors,
      ...query.data,
    };
    return { juz, manzil, hizb, ruku };
  }, [query.data]);
  return {
    colors,
    readingTextScale: query.data?.readingTextScale,
    connectionTextScale: query.data?.connectionTextScale,
    preferencesPending: query.isPending && query.isFetching,
    recordingSet,
    recordingSetId: recordingSet?.id ?? defaultQuranRecordingSetId,
    save,
    loading: (query.isPending && query.isFetching) || catalog.isLoading,
  };
}
