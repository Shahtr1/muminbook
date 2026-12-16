import { formatSadaPlaybackTime, useSadaPlayback } from '@muminbook/sada';
import type { WindowTabPlaybackSource } from '../windows/types';

export const SadaTabPlaybackSource: WindowTabPlaybackSource = ({
  sessionId,
  children,
}) => {
  const { track, controls } = useSadaPlayback(sessionId);
  return children(
    track && {
      ...controls,
      title: track.title,
      detail: track.reciter,
      seek: controls.seek && {
        ...controls.seek,
        formatTime: formatSadaPlaybackTime,
      },
    }
  );
};
