import { useQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';
import {
  usePendingSuhufAyah,
  useSuhufRecitationPlayer,
} from '@muminbook/suhuf';
import {
  chapterRecitation,
  getRecitedAyah,
} from '@muminbook/web/reading/api/quranRecitations';
import {
  useSadaPlaybackPosition,
  useSadaPlaybackSelector,
} from '@muminbook/sada';

export const QuranPlaybackReference = memo(function QuranPlaybackReference() {
  const position = useSadaPlaybackPosition();
  const { surah, recordingSetId, origin } = useSadaPlaybackSelector(
    (state) => ({
      surah: state.queue[state.index]?.surah,
      recordingSetId: state.queue[state.index]?.recordingSetId,
      origin: state.origin,
    })
  );
  const player = useSuhufRecitationPlayer();
  const selection = usePendingSuhufAyah();
  const chapter = useQuery({
    ...chapterRecitation(recordingSetId ?? '', surah ?? 0),
    enabled: Boolean(recordingSetId && surah),
  });
  const currentAyah =
    chapter.data && getRecitedAyah(chapter.data.timings, position);
  const canNavigate = useMemo(
    () =>
      Boolean(
        origin &&
        surah &&
        currentAyah &&
        player?.canNavigateToAyah?.(origin, surah, currentAyah)
      ),
    [currentAyah, origin, player?.canNavigateToAyah, surah]
  );

  if (selection) {
    const { surah, ayah } = selection;
    return (
      <span role="status" aria-label={`Loading Surah ${surah}, ayah ${ayah}`}>
        {surah}:{ayah}
      </span>
    );
  }
  if (!surah || !currentAyah) return null;
  const label = `Surah ${surah}, ayah ${currentAyah}`;
  if (!origin || !canNavigate)
    return (
      <span aria-label={label}>
        {surah}:{currentAyah}
      </span>
    );

  return (
    <button
      type="button"
      className="suhuf-playback-ayah"
      aria-label={`Go to ${label}`}
      onClick={() => player?.navigateToAyah?.(origin, surah, currentAyah)}
    >
      {surah}:{currentAyah}
    </button>
  );
});
