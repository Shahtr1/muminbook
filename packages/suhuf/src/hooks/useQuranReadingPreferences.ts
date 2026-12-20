import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  defaultQuranRecordingSetId,
  READING_TEXT_SCALE,
} from '@muminbook/core';
import { quranRecitationCatalog } from '@muminbook/web/reading/api/quranRecitations';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
  type QuranReadingPreferences,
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
  const catalog = useQuery(quranRecitationCatalog);
  const sets = catalog.data ?? [];
  const recordingSet =
    sets.find(({ id }) => id === query.data?.recordingSetId) ??
    sets.find(({ id }) => id === defaultQuranRecordingSetId) ??
    sets[0];
  const save = useMutation({
    mutationKey: queryKey,
    scope: { id: 'suhuf-quran-reading-preferences' },
    mutationFn: saveQuranReadingPreferences,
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
    preferencesPending: query.isPending && query.isFetching,
    recordingSet,
    recordingSetId: recordingSet?.id ?? defaultQuranRecordingSetId,
    save,
    loading: (query.isPending && query.isFetching) || catalog.isLoading,
  };
}

export function useReadingTextScale(source?: string, legacyScale?: number) {
  const { books } = useBooks();
  const book = books.find(({ uuid }) => uuid === source);
  const language =
    book?.sourceMetadata?.language === 'ar' || source === 'indopak'
      ? 'ar'
      : 'en';
  const { readingTextScale, save, preferencesPending } =
    useQuranReadingPreferences();
  const toast = useXToast();
  const pendingScales = useMutationState({
    filters: { mutationKey: queryKey, status: 'pending', exact: true },
    select: ({ state }) =>
      (state.variables as QuranReadingPreferences | undefined)
        ?.readingTextScale,
  });
  const textScale =
    pendingScales
      .map((scales) => scales?.[language])
      .filter((scale) => scale !== undefined)
      .at(-1) ??
    readingTextScale?.[language] ??
    legacyScale ??
    READING_TEXT_SCALE.default;
  const onTextScaleChange = preferencesPending
    ? undefined
    : (change: number) => {
        const scale = Math.min(
          READING_TEXT_SCALE.max,
          Math.max(READING_TEXT_SCALE.min, textScale + change)
        );
        void save
          .mutateAsync({ readingTextScale: { [language]: scale } })
          .catch(toast.error);
      };
  return { textScale, onTextScaleChange };
}
