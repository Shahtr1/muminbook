import { SadaPlaybackSeek, useSadaPlaybackTransport } from '@muminbook/sada';
import type { WindowTabPlaybackSource } from '../../windows/types';

export const SadaTabPlaybackSource: WindowTabPlaybackSource = ({
  sessionId,
  children,
}) => {
  const { track, controls } = useSadaPlaybackTransport(sessionId);
  return children(
    track && {
      ...controls,
      title: track.title,
      detail: track.reciter,
      seekControl: <SadaPlaybackSeek sessionId={sessionId} />,
    }
  );
};
