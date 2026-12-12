import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
} from '../suhuf.service';
import { defaultQuranDivisionColors } from '../quranDivisionColors';

const queryKey = ['suhuf', 'quran-reading-preferences'];

export function useQuranReadingPreferences(enabled: boolean) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: getQuranReadingPreferences,
    enabled,
    retry: false,
    staleTime: 60_000,
  });
  const save = useMutation({
    scope: { id: 'suhuf-quran-reading-preferences' },
    mutationFn: saveQuranReadingPreferences,
    onSuccess: (colors) => client.setQueryData(queryKey, colors),
  });
  const colors = useMemo(
    () => ({ ...defaultQuranDivisionColors, ...query.data }),
    [query.data]
  );
  return { colors, save, loading: query.isPending && query.isFetching };
}
