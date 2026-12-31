import {
  PlaybackButton,
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import type { CSSProperties, RefObject } from 'react';
import { LuListOrdered } from '../../icons/SadaIcons';
import { formatTime } from '../../library/catalog';
import { useSadaPlayback } from '../../playback/hooks/useSadaPlayback';
import { RecitationDetails, RecitationMark } from '../RecitationDetails';
import { SadaAction } from '../SadaAction';
import { SadaPlaybackModes, SadaVolumeControl } from '../SadaPlaybackModes';

export function SadaDock({
  listOpen,
  onListChange,
  onViewChange,
  browseTrigger,
  listTrigger,
}: {
  listOpen: boolean;
  onListChange: (open: boolean) => void;
  onViewChange: (nowPlaying: boolean) => void;
  browseTrigger: RefObject<HTMLButtonElement | null>;
  listTrigger: RefObject<HTMLButtonElement | null>;
}) {
  const { track, controls } = useSadaPlayback();
  const progress = controls.seek
    ? Math.min(100, (controls.seek.position / controls.seek.duration) * 100)
    : 0;
  return (
    <footer
      className="sada-dock"
      data-active-track={Boolean(track)}
      data-seekable={Boolean(controls.seek)}
      style={{ '--sada-position': `${progress}%` } as CSSProperties}
    >
      <div className="sada-mini">
        <button
          type="button"
          className="sada-mini-title"
          ref={browseTrigger}
          aria-label={
            track ? `Open Now Playing, ${track.title}` : 'Open Now Playing'
          }
          onClick={() => onViewChange(true)}
        >
          <RecitationMark track={track} />
          <RecitationDetails track={track} />
        </button>
        <div className="sada-mini-play">
          <PlaybackButton
            status={controls.status}
            onClick={controls.toggle}
            disabled={!track}
          />
        </div>
      </div>
      <div className="sada-primary-controls">
        {controls.seek && (
          <PlaybackSeek {...controls.seek} formatTime={formatTime} />
        )}
        <PlaybackTransport {...controls} disabled={!track} />
      </div>
      <div className="sada-secondary-controls">
        <SadaPlaybackModes />
        <div className="sada-dock-output">
          <SadaVolumeControl />
          <SadaAction
            ref={listTrigger}
            label="Recitation list"
            highlighted={listOpen}
            aria-expanded={listOpen}
            onClick={() => onListChange(!listOpen)}
          >
            <LuListOrdered />
          </SadaAction>
        </div>
      </div>
    </footer>
  );
}
