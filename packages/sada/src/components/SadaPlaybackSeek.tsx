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
}: {
  sessionId?: string;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
}) {
  const seek = useSadaPlaybackSeek(sessionId);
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
