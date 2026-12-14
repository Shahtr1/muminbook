import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { defaultQuranRecordingSetId } from '@muminbook/core';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
} from '../suhuf.service';
import { defaultQuranDivisionColors } from '../quranDivisionColors';

const queryKey = ['suhuf', 'quran-reading-preferences'];

export function useQuranReadingPreferences() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: getQuranReadingPreferences,
    retry: false,
    staleTime: 60_000,
  });
  const save = useMutation({
    scope: { id: 'suhuf-quran-reading-preferences' },
    mutationFn: saveQuranReadingPreferences,
    onSuccess: (colors) => client.setQueryData(queryKey, colors),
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
    recordingSetId: query.data?.recordingSetId ?? defaultQuranRecordingSetId,
    save,
    loading: query.isPending && query.isFetching,
  };
}
