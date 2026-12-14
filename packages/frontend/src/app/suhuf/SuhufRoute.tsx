import { createPortal } from 'react-dom';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  Suhuf,
  useSuhufPlaybackAppearance,
  type SuhufRecitationPlayer,
} from '@muminbook/suhuf';
import { useCallback } from 'react';
import { SadaWidget, useSadaPlayback } from '@muminbook/sada';
import { sadaWindowPath } from '../sada/sadaPaths';
import { useOpenSuhuf } from './hooks/useOpenSuhuf';
import type { WindowOutletContext } from '../windows/types';

export function SuhufRoute({
  onSuhufRenamed,
}: {
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { headerSlot, setWindowChromeHidden } =
    useOutletContext<WindowOutletContext>();
  const { id } = useParams<'id'>();
  const openNewSuhuf = useOpenSuhuf();
  const navigate = useNavigate();
  const { state, track, dispatch } = useSadaPlayback();
  const playbackAppearance = useSuhufPlaybackAppearance();
  const start = useCallback<SuhufRecitationPlayer['start']>(
    (queue, index, position, origin) =>
      dispatch({ type: 'start', queue, index, position, origin }),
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
        widget: (
          <SadaWidget
            variant="rail"
            appearance={playbackAppearance}
            onOpenSada={() => void navigate(sadaWindowPath('now-playing'))}
          />
        ),
      }}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
    />
  );
}
