import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router-dom';
import {
  Suhuf,
  useSuhufPlaybackAppearance,
  type SuhufRecitationPlayer,
} from '@muminbook/suhuf';
import { useCallback } from 'react';
import {
  SadaPlaybackSession,
  SadaWidget,
  useSadaPlayback,
} from '@muminbook/sada';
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
  const { state, track, dispatch } = useSadaPlayback();
  const playbackAppearance = useSuhufPlaybackAppearance();
  const start = useCallback<SuhufRecitationPlayer['start']>(
    (queue, index, position, origin, paused) =>
      dispatch({ type: 'start', queue, index, position, origin, paused }),
    [dispatch]
  );

  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onSuhufRenamed={onSuhufRenamed}
      onFocusModeChange={setWindowChromeHidden}
      recitationPlayer={{
        origin: state.origin,
        surah: track?.surah,
        recordingSetId: track?.recordingSetId,
        position: state.position,
        status: state.status,
        finished: state.finished,
        start,
        widget: <SadaWidget variant="rail" appearance={playbackAppearance} />,
      }}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
    />
  );
}
