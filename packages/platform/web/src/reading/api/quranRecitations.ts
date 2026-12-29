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

export interface ChapterRecitation {
  audioUrl: string;
  durationMs?: number | null;
  timings: {
    ayah: number;
    startMs: number;
    endMs: number;
    words?: [position: number, startMs: number, endMs: number][];
  }[];
}

export interface ChapterAudioFile {
  surah: number;
  audioUrl: string;
  fileSizeBytes?: number | null;
  durationMs?: number | null;
}

export const chapterAudioFiles = (set: string) =>
  queryOptions({
    queryKey: ['quran-chapter-audio-files', set],
    queryFn: ({ signal }) =>
      API.get<ChapterAudioFile[]>(`/books/quran-recitations/${set}`, {
        signal,
      }),
    retry: false,
    staleTime: 60_000,
  });

export function getRecitedAyah(
  timings: ChapterRecitation['timings'],
  position: number
) {
  const milliseconds = position * 1000;
  let previous: ChapterRecitation['timings'][number] | undefined;
  let next: ChapterRecitation['timings'][number] | undefined;
  for (const timing of timings) {
    if (milliseconds >= timing.startMs && milliseconds < timing.endMs)
      return timing.ayah;
    if (
      timing.endMs <= milliseconds &&
      (!previous || timing.endMs > previous.endMs)
    )
      previous = timing;
    if (
      timing.startMs > milliseconds &&
      (!next || timing.startMs < next.startMs)
    )
      next = timing;
  }
  // Keep the same full ayah visible between successive segments of its recitation.
  return previous?.ayah === next?.ayah ? previous?.ayah : undefined;
}

export const chapterRecitation = (set: string, surah: number) =>
  queryOptions({
    queryKey: ['quran-chapter-recitation', set, surah],
    queryFn: async () => {
      if (
        !/^[1-9][0-9]{0,14}$/u.test(set) ||
        !Number.isInteger(surah) ||
        surah < 1 ||
        surah > 114
      )
        throw new Error('Unknown Quran recording');
      // Keep the request and its retry available to playback if the text view closes.
      const path = `/books/quran-recitations/${set}/${surah}`;
      try {
        return await API.get<ChapterRecitation>(path);
      } catch (error) {
        if (!error || typeof error !== 'object') throw error;
        const status = 'status' in error ? error.status : undefined;
        const code = 'code' in error ? error.code : undefined;
        if (
          status === 502 ||
          status === 503 ||
          status === 504 ||
          code === 'ERR_NETWORK' ||
          code === 'ECONNABORTED' ||
          code === 'ETIMEDOUT'
        )
          return API.get<ChapterRecitation>(path);
        throw error;
      }
    },
    retry: false,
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
