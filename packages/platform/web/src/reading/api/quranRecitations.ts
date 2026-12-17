import { queryOptions, type QueryClient } from '@tanstack/react-query';
import type { QuranRecordingSet } from '@muminbook/core';
import API from '../../transport';

export type { QuranRecordingSet } from '@muminbook/core';

export function quranChapterRecordingId(recordingSetId: string, surah: number) {
  return `${recordingSetId}:${surah}`;
}

export function quranRecordingSetLabel(set: QuranRecordingSet) {
  return [set.name, set.style, set.qiraat, set.beta ? 'Beta' : null]
    .filter(Boolean)
    .join(' · ');
}

export const quranRecitationCatalog = queryOptions({
  queryKey: ['quran-recitation-catalog'],
  queryFn: ({ signal }) =>
    API.get<QuranRecordingSet[]>('/books/quran-recitations', { signal }),
  staleTime: 60_000,
});

interface ChapterRecitation {
  audioUrl: string;
  timings: {
    ayah: number;
    startMs: number;
    endMs: number;
    words?: [position: number, startMs: number, endMs: number][];
  }[];
}

export function getRecitedAyah(
  timings: ChapterRecitation['timings'],
  position: number
) {
  const milliseconds = position * 1000;
  return timings.find(
    ({ startMs, endMs }) => milliseconds >= startMs && milliseconds < endMs
  )?.ayah;
}

export const chapterRecitation = (set: string, surah: number) =>
  queryOptions({
    queryKey: ['quran-chapter-recitation', set, surah],
    queryFn: ({ signal }) => {
      if (
        !/^[1-9][0-9]{0,14}$/u.test(set) ||
        !Number.isInteger(surah) ||
        surah < 1 ||
        surah > 114
      )
        throw new Error('Unknown Quran recording');
      return API.get<ChapterRecitation>(
        `/books/quran-recitations/${set}/${surah}`,
        { signal }
      );
    },
    staleTime: 60_000,
  });

export async function loadQuranChapterAudio(
  queryClient: QueryClient,
  { recordingSetId, surah }: { recordingSetId?: string; surah: number }
) {
  if (!recordingSetId) throw new Error('Unknown Quran recording set');
  return (
    await queryClient.fetchQuery(chapterRecitation(recordingSetId, surah))
  ).audioUrl;
}
