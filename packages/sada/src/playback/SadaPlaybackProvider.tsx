import {
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  SadaPlaybackContext,
  PlaybackSessionContext,
  useSadaPlaybackSelector,
} from './hooks/useSadaPlayback';
import { StreamedRecitation } from '../components/StreamedRecitation';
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
import { defaultPlaybackSession } from './playbackSessions';
import { PlaybackStore } from './playbackStore';
import { connectSystemPlayback, type SystemPlayback } from './systemPlayback';

export function SadaPlaybackProvider({
  children,
  initial = initialPlayback,
  preview = false,
  accountId,
  resolveAudio,
  systemPlayback,
  preparePlayback,
}: {
  children: ReactNode;
  initial?: PlaybackState;
  preview?: boolean;
  accountId?: string;
  resolveAudio?: ResolvePlaybackAudio;
  systemPlayback?: SystemPlayback;
  preparePlayback?: (state: PlaybackState) => PlaybackState;
}) {
  const [playback] = useState(() => {
    const sessions = accountId
      ? loadPlaybackSessions(accountId, resolveAudio)
      : new Map<string, PlaybackState>();
    if (!sessions.has(defaultPlaybackSession))
      sessions.set(defaultPlaybackSession, initial);
    if (preparePlayback)
      for (const [key, state] of sessions)
        sessions.set(key, preparePlayback(state));
    return new PlaybackStore({ sessions, output: defaultPlaybackSession });
  });
  useSavePlaybackSessions(accountId, playback);
  useEffect(() => {
    if (systemPlayback && !preview)
      return connectSystemPlayback(playback, systemPlayback);
  }, [playback, preview, systemPlayback]);

  return (
    <SadaPlaybackContext.Provider value={playback}>
      <PlaybackSessionContext.Provider value={defaultPlaybackSession}>
        <PlaybackOutput preview={preview} />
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

function PlaybackOutput({ preview }: { preview: boolean }) {
  const store = useContext(SadaPlaybackContext);
  if (!store) throw new Error('SadaPlaybackProvider is required');
  const session = useSyncExternalStore(
    store.subscribeOutput,
    store.getOutput,
    store.getOutput
  );
  useSadaPlaybackSelector(
    ({ position: _position, ...media }) => media,
    session
  );
  // Read the exact starting position when mounting a new audio element.
  const state = store.getSession(session);
  const track = state.queue[state.index];
  const { mediaRevision } = state;
  const dispatchOutput = useCallback(
    (action: PlaybackAction) => {
      const selected = store.getSession(session);
      if (
        selected.queue[selected.index] !== track ||
        selected.mediaRevision !== mediaRevision
      )
        return;
      store.dispatch({ session, action, fromOutput: true });
    },
    [store, session, track, mediaRevision]
  );
  const nextTrack = state.queue[state.index + 1];
  const streamPlaying = Boolean(track?.loadAudio && state.status === 'playing');

  useEffect(() => {
    if (streamPlaying) void nextTrack?.loadAudio?.().catch(() => undefined);
  }, [nextTrack, streamPlaying]);
  useEffect(() => {
    if (!preview || track?.loadAudio) return;
    if (state.status === 'buffering') {
      const timer = window.setTimeout(
        () => dispatchOutput({ type: 'ready' }),
        350
      );
      return () => window.clearTimeout(timer);
    }
    if (state.status === 'playing') {
      const timer = window.setInterval(
        () => dispatchOutput({ type: 'tick' }),
        1000
      );
      return () => window.clearInterval(timer);
    }
  }, [dispatchOutput, preview, state.status, track]);

  return track?.loadAudio && !state.cued ? (
    <StreamedRecitation
      key={`${track.id}:${state.mediaRevision}`}
      sessionId={session}
      recordingId={track.id}
      loadAudio={track.loadAudio}
      state={state}
      dispatch={dispatchOutput}
    />
  ) : null;
}
