import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';
import { chapterRecitation } from '@muminbook/suhuf';
import { useSadaPlaybackSelector } from '@muminbook/sada';

export const QuranPlaybackReference = memo(function QuranPlaybackReference() {
  const { position, surah, recordingSetId } = useSadaPlaybackSelector(
    (state) => ({
      position: state.position,
      surah: state.queue[state.index]?.surah,
      recordingSetId: state.queue[state.index]?.recordingSetId,
    })
  );
  const chapter = useQuery({
    ...chapterRecitation(recordingSetId ?? '', surah ?? 0),
    enabled: Boolean(recordingSetId && surah),
  });
  const currentAyah = chapter.data?.timings.find(
    ({ startMs, endMs }) =>
      position * 1000 >= startMs && position * 1000 < endMs
  )?.ayah;

  if (!surah || !currentAyah) return null;

  return (
    <span aria-label={`Surah ${surah}, ayah ${currentAyah}`}>
      {surah}:{currentAyah}
    </span>
  );
});
