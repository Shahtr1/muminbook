import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { quranRecordingSets, type QuranRecordingSetId } from '@muminbook/core';
import {
  loadSuhufChapterAudio,
  Suhuf,
  useSuhufPlaybackAppearance,
} from '@muminbook/suhuf';
import {
  SadaPlaybackSession,
  SadaWidget,
  useUpdatePlaybackSessions,
} from '@muminbook/sada';
import { useCallback } from 'react';
import { useOpenSuhuf } from './hooks/useOpenSuhuf';
import { suhufPlaybackSessionId } from './suhufPlaybackSessionId';
import type { WindowOutletContext } from '../windows/types';

export function SuhufRoute({
  onSuhufRenamed,
}: {
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { id } = useParams<'id'>();
  return (
    <SadaPlaybackSession id={suhufPlaybackSessionId(id)}>
      <SuhufWindow id={id} onSuhufRenamed={onSuhufRenamed} />
    </SadaPlaybackSession>
  );
}

function SuhufWindow({
  id,
  onSuhufRenamed,
}: {
  id?: string;
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { headerSlot, setWindowChromeHidden } =
    useOutletContext<WindowOutletContext>();
  const openNewSuhuf = useOpenSuhuf();
  const playbackAppearance = useSuhufPlaybackAppearance();
  const queryClient = useQueryClient();
  const updatePlaybackSessions = useUpdatePlaybackSessions();
  const onQuranReciterChanged = useCallback(
    (recordingSetId: QuranRecordingSetId) => {
      updatePlaybackSessions((session, state) => {
        const current = state.queue[state.index];
        if (
          !session.startsWith(suhufPlaybackSessionId()) ||
          !state.origin ||
          !current?.recordingSetId ||
          current.recordingSetId === recordingSetId
        )
          return;
        const queue = state.queue.map((track) => ({
          ...track,
          id: `suhuf-${recordingSetId}-${track.surah}`,
          reciter: quranRecordingSets[recordingSetId].name,
          recordingSetId,
          loadAudio: () =>
            loadSuhufChapterAudio(queryClient, {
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
    [queryClient, updatePlaybackSessions]
  );

  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onSuhufRenamed={onSuhufRenamed}
      onFocusModeChange={setWindowChromeHidden}
      onQuranReciterChanged={onQuranReciterChanged}
      recitationPlayer={{
        widget: <SadaWidget variant="rail" appearance={playbackAppearance} />,
      }}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
    />
  );
}
