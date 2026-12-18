import { PlaybackSeek } from '@muminbook/web/ui/PlaybackControls';
import { formatTime } from '../catalog';
import {
  useSadaPlaybackPosition,
  useSadaPlaybackSeek,
} from '../hooks/useSadaPlayback';

export function SadaPlaybackSeek({
  sessionId,
  disabled,
}: {
  sessionId?: string;
  disabled?: boolean;
}) {
  const seek = useSadaPlaybackSeek(sessionId);
  return seek ? (
    <PlaybackSeek {...seek} disabled={disabled} formatTime={formatTime} />
  ) : null;
}

export function SadaPlaybackElapsed() {
  const position = useSadaPlaybackPosition();
  return <span aria-label="Elapsed playback time">{formatTime(position)}</span>;
}
