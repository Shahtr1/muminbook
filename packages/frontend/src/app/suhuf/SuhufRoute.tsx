import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router-dom';
import { Suhuf, useSuhufPlaybackAppearance } from '@muminbook/suhuf';
import {
  SadaPlaybackSession,
  SadaWidget,
  usePausePlaybackSessions,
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
  const pausePlaybackSessions = usePausePlaybackSessions();
  const stopSuhufRecitations = useCallback(
    () =>
      pausePlaybackSessions((session) =>
        session.startsWith(suhufPlaybackSessionId())
      ),
    [pausePlaybackSessions]
  );

  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onSuhufRenamed={onSuhufRenamed}
      onFocusModeChange={setWindowChromeHidden}
      onQuranReciterChanged={stopSuhufRecitations}
      recitationPlayer={{
        widget: <SadaWidget variant="rail" appearance={playbackAppearance} />,
      }}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
    />
  );
}
