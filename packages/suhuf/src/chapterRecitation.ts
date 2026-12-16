import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { quranRecordingSets } from '@muminbook/core';
import API from '@muminbook/web/transport';

interface ChapterRecitation {
  audioUrl: string;
  timings: {
    ayah: number;
    startMs: number;
    endMs: number;
    words?: [position: number, startMs: number, endMs: number][];
  }[];
}

export const chapterRecitation = (set: string, surah: number) =>
  queryOptions({
    queryKey: ['suhuf-chapter-recitation', set, surah],
    queryFn: ({ signal }) => {
      if (
        !Object.hasOwn(quranRecordingSets, set) ||
        !Number.isInteger(surah) ||
        surah < 1 ||
        surah > 114
      )
        throw new Error('Unknown Quran recording');
      return API.get<ChapterRecitation>(
        `/suhuf/quran-recitations/${set}/${surah}`,
        { signal }
      );
    },
    staleTime: Infinity,
  });

export async function loadSuhufChapterAudio(
  queryClient: QueryClient,
  { recordingSetId, surah }: { recordingSetId?: string; surah: number }
) {
  if (!recordingSetId) throw new Error('Unknown Quran recording set');
  return (
    await queryClient.fetchQuery(chapterRecitation(recordingSetId, surah))
  ).audioUrl;
}
