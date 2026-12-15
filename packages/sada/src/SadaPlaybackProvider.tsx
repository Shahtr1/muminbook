import {
  useCallback,
  useEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import {
  SadaPlaybackContext,
  PlaybackSessionContext,
} from './hooks/useSadaPlayback';
import { StreamedRecitation } from './components/StreamedRecitation';
import { useSavePlaybackSessions } from './hooks/useSavePlaybackSessions';
import {
  loadPlaybackSessions,
  type ResolvePlaybackAudio,
} from './playbackStorage';
import {
  initialPlayback,
  type PlaybackAction,
  type PlaybackState,
} from './playback';
import {
  defaultPlaybackSession,
  reducePlaybackSessions,
  type SessionAction,
} from './playbackSessions';

export function SadaPlaybackProvider({
  children,
  initial = initialPlayback,
  preview = false,
  accountId,
  resolveAudio,
}: {
  children: ReactNode;
  initial?: PlaybackState;
  preview?: boolean;
  accountId?: string;
  resolveAudio?: ResolvePlaybackAudio;
}) {
  const [playback, dispatch] = useReducer(
    reducePlaybackSessions,
    initial,
    (state) => {
      const sessions = accountId
        ? loadPlaybackSessions(accountId, resolveAudio)
        : new Map<string, PlaybackState>();
      if (!sessions.has(defaultPlaybackSession))
        sessions.set(defaultPlaybackSession, state);
      return { sessions, output: defaultPlaybackSession };
    }
  );
  useSavePlaybackSessions(accountId, playback.sessions);

  return (
    <SadaPlaybackContext.Provider
      value={{ sessions: playback.sessions, dispatch }}
    >
      <PlaybackSessionContext.Provider value={defaultPlaybackSession}>
        <PlaybackOutput
          preview={preview}
          key={playback.output}
          session={playback.output}
          state={playback.sessions.get(playback.output) ?? initialPlayback}
          dispatchSession={dispatch}
        />
        {children}
      </PlaybackSessionContext.Provider>
    </SadaPlaybackContext.Provider>
  );
}

export function SadaPlaybackSession({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <PlaybackSessionContext.Provider value={id}>
      {children}
    </PlaybackSessionContext.Provider>
  );
}

function PlaybackOutput({
  preview,
  session,
  state,
  dispatchSession,
}: {
  preview: boolean;
  session: string;
  state: PlaybackState;
  dispatchSession: Dispatch<SessionAction>;
}) {
  const dispatch = useCallback(
    (action: PlaybackAction) =>
      dispatchSession({ session, action, fromOutput: true }),
    [dispatchSession, session]
  );
  const track = state.queue[state.index];
  const nextTrack = state.queue[state.index + 1];
  const streamPlaying = Boolean(track?.loadAudio && state.status === 'playing');
  useEffect(() => {
    if (streamPlaying) void nextTrack?.loadAudio?.().catch(() => undefined);
  }, [nextTrack, streamPlaying]);
  useEffect(() => {
    if (!preview || track?.loadAudio) return;
    if (state.status === 'buffering') {
      const timer = window.setTimeout(() => dispatch({ type: 'ready' }), 350);
      return () => window.clearTimeout(timer);
    }
    if (state.status === 'playing') {
      const timer = window.setInterval(() => dispatch({ type: 'tick' }), 1000);
      return () => window.clearInterval(timer);
    }
  }, [dispatch, preview, state.status, track]);

  return track?.loadAudio && !state.cued ? (
    <StreamedRecitation
      key={`${track.id}:${state.mediaRevision}`}
      sessionId={session}
      loadAudio={track.loadAudio}
      state={state}
      dispatch={dispatch}
    />
  ) : null;
}
