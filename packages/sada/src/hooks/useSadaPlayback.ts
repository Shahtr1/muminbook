import { createContext, useCallback, useContext } from 'react';
import type { Dispatch } from 'react';
import {
  initialPlayback,
  type PlaybackAction,
  type PlaybackState,
} from '../playback';
import {
  defaultPlaybackSession,
  type SessionAction,
} from '../playbackSessions';

export const PlaybackSessionContext = createContext(defaultPlaybackSession);

export const SadaPlaybackContext = createContext<{
  sessions: ReadonlyMap<string, PlaybackState>;
  dispatch: Dispatch<SessionAction>;
} | null>(null);

export function useSadaPlayback(sessionId?: string) {
  const playback = useContext(SadaPlaybackContext);
  const currentSession = useContext(PlaybackSessionContext);
  const session = sessionId ?? currentSession;
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  const { sessions, dispatch: dispatchSession } = playback;
  const state = sessions.get(session) ?? initialPlayback;
  const dispatch = useCallback(
    (action: PlaybackAction) => dispatchSession({ session, action }),
    [dispatchSession, session]
  );
  const track = state.queue[state.index];
  const duration = state.mediaDuration ?? track?.duration;

  return {
    state,
    dispatch,
    track,
    controls: {
      status: state.status,
      toggle: () => dispatch({ type: 'toggle' }),
      previous: track ? () => dispatch({ type: 'previous' }) : undefined,
      next:
        state.index + 1 < state.queue.length ||
        (track && state.repeat === 'all')
          ? () => dispatch({ type: 'next' })
          : undefined,
      seek:
        duration && state.status !== 'failed'
          ? {
              position: state.position,
              duration,
              onChange: (value: number) => dispatch({ type: 'seek', value }),
            }
          : undefined,
    },
  };
}
