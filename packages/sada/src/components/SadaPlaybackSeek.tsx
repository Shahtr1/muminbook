import { PlaybackSeek } from '@muminbook/web/ui/PlaybackControls';
import { formatTime } from '../library/catalog';
import {
  useSadaPlaybackPosition,
  useSadaPlaybackSeek,
} from '../playback/hooks/useSadaPlayback';

export function SadaPlaybackSeek({
  sessionId,
  disabled,
  orientation,
  readOnly,
}: {
  sessionId?: string;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  readOnly?: boolean;
}) {
  const seek = useSadaPlaybackSeek(sessionId);
  if (seek && readOnly) {
    const position = Math.min(seek.duration, Math.max(0, seek.position));
    const elapsed = formatTime(position);
    const total = formatTime(seek.duration);
    return (
      <div className="playback-seek">
        <div
          className="sada-playback-progress"
          role="progressbar"
          aria-label="Playback progress"
          aria-valuemin={0}
          aria-valuemax={seek.duration}
          aria-valuenow={position}
          aria-valuetext={`${elapsed} of ${total}`}
        >
          <span style={{ width: `${(100 * position) / seek.duration}%` }} />
        </div>
        <span className="playback-elapsed">{elapsed}</span>
        <span className="sada-playback-total">{total}</span>
      </div>
    );
  }
  return seek ? (
    <PlaybackSeek
      {...seek}
      disabled={disabled}
      orientation={orientation}
      formatTime={formatTime}
    />
  ) : null;
}

export function SadaPlaybackElapsed() {
  const position = useSadaPlaybackPosition();
  return <span aria-label="Elapsed playback time">{formatTime(position)}</span>;
}
