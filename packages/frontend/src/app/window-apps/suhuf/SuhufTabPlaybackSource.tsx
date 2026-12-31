import { useEffect } from 'react';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '@muminbook/sada';
import { useSuhufRecitationSource } from '@muminbook/suhuf';
import { SadaTabPlaybackSource } from '../sada/SadaTabPlaybackSource';
import type { WindowTabPlaybackSource } from '../../windows/types';
import { suhufPlaybackSessionId } from './suhufPlaybackSessionId';

export const SuhufTabPlaybackSource: WindowTabPlaybackSource = ({
  sessionId,
  children,
}) => {
  const state = useSadaPlaybackSelector(
    ({ origin, status, finished }) => ({ origin, status, finished }),
    sessionId
  );
  const dispatch = useSadaPlaybackDispatch(sessionId);
  const workspaceId = sessionId.slice(suhufPlaybackSessionId().length);
  const sourceOpen = useSuhufRecitationSource(workspaceId, state.origin);
  useEffect(() => {
    if (
      sourceOpen === false &&
      (state.status === 'playing' || state.status === 'buffering')
    ) {
      dispatch({ type: 'pause' });
    }
  }, [sourceOpen, state.status, dispatch]);

  if (!sourceOpen || state.finished) return children(undefined);
  return (
    <SadaTabPlaybackSource sessionId={sessionId}>
      {children}
    </SadaTabPlaybackSource>
  );
};
