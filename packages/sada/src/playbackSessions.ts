import {
  initialPlayback,
  playbackReducer,
  type PlaybackAction,
  type PlaybackState,
} from './playback';

export const defaultPlaybackSession = 'sada';

export interface PlaybackSessions {
  sessions: ReadonlyMap<string, PlaybackState>;
  output: string;
}

export interface SessionAction {
  session: string;
  action: PlaybackAction;
  fromOutput?: boolean;
}

export function reducePlaybackSessions(
  state: PlaybackSessions,
  { session, action, fromOutput }: SessionAction
): PlaybackSessions {
  const current = state.sessions.get(session) ?? initialPlayback;
  if (fromOutput && (state.output !== session || !current.queue.length))
    return state;
  const next = playbackReducer(current, action);
  if (next === current) return state;

  const sessions = new Map(state.sessions);
  sessions.set(session, next);
  const startsPlayback =
    next.status === 'buffering' || next.status === 'playing';
  if (!startsPlayback || state.output === session)
    return { ...state, sessions };

  const previous = sessions.get(state.output);
  if (previous) {
    sessions.set(state.output, {
      ...previous,
      status:
        previous.status === 'playing' || previous.status === 'buffering'
          ? 'paused'
          : previous.status,
      seekRequest: undefined,
    });
  }
  return { sessions, output: session };
}
