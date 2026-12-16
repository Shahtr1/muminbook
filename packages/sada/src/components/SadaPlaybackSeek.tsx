import { PlaybackSeek } from '@muminbook/web/ui/PlaybackControls';
import { formatTime } from '../catalog';
import { useSadaPlaybackSeek } from '../hooks/useSadaPlayback';

export function SadaPlaybackSeek({ sessionId }: { sessionId?: string }) {
  const seek = useSadaPlaybackSeek(sessionId);
  return seek ? <PlaybackSeek {...seek} formatTime={formatTime} /> : null;
}
