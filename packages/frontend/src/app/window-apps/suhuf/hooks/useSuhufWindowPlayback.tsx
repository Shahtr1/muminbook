import type { QuranRecordingSetId } from '@muminbook/core';
import {
  SadaPlaybackElapsed,
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
  useSadaPlaybackTransport,
  useUpdatePlaybackSessions,
} from '@muminbook/sada';
import type { SuhufRecitationPlayer } from '@muminbook/suhuf';
import {
  loadQuranChapterAudio,
  quranChapterRecordingId,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { SuhufRailPlayback } from '../components/SuhufRailPlayback';
import { suhufPlaybackSessionId } from '../suhufPlaybackSessionId';

export function useSuhufWindowPlayback(workspaceId?: string) {
  const playback = useSadaPlaybackSelector((state) => ({
    origin: state.origin,
    surah: state.queue[state.index]?.surah,
    finished: state.finished,
  }));
  const { track, controls } = useSadaPlaybackTransport();
  const dispatchPlayback = useSadaPlaybackDispatch();
  const queryClient = useQueryClient();
  const updatePlaybackSessions = useUpdatePlaybackSessions();
  const startRecitation = useCallback<
    NonNullable<SuhufRecitationPlayer['start']>
  >(
    (
      queue,
      index: number,
      position: number,
      origin: string,
      paused?: boolean
    ) => {
      dispatchPlayback({
        type: 'start',
        queue,
        index,
        position,
        origin,
        paused,
      });
    },
    [dispatchPlayback]
  );
  const onQuranReciterChanged = useCallback(
    (recordingSetId: QuranRecordingSetId) => {
      const reciter = queryClient
        .getQueryData(quranRecitationCatalog.queryKey)
        ?.find(({ id }) => id === recordingSetId);
      if (!reciter) return;
      updatePlaybackSessions((session, state) => {
        const current = state.queue[state.index];
        if (
          !workspaceId ||
          session !== suhufPlaybackSessionId(workspaceId) ||
          !state.origin ||
          !current?.recordingSetId ||
          current.recordingSetId === recordingSetId
        )
          return;
        const queue = state.queue.map((track) => ({
          ...track,
          id: quranChapterRecordingId(recordingSetId, track.surah),
          reciter: reciter.name,
          recordingSetId,
          loadAudio: () =>
            loadQuranChapterAudio(queryClient, {
              recordingSetId,
              surah: track.surah,
            }),
        }));
        return {
          type: 'start',
          queue,
          index: state.index,
          position: state.position,
          origin: state.origin,
          paused: true,
        };
      });
    },
    [queryClient, updatePlaybackSessions, workspaceId]
  );

  const recitationPlayer: SuhufRecitationPlayer = {
    ...playback,
    status: controls.status,
    transport: {
      ...controls,
      disabled: !track,
      elapsed: track && <SadaPlaybackElapsed />,
    },
    start: startRecitation,
    widget: <SuhufRailPlayback />,
  };
  return { recitationPlayer, onQuranReciterChanged };
}
