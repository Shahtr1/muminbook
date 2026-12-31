import {
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import { StreamedRecitation } from '../../components/StreamedRecitation';
import { SadaPlaybackContext } from '../SadaPlaybackContext';
import { useSadaPlaybackSelector } from '../hooks/useSadaPlayback';
import type { PlaybackAction } from '../playback';

export function SadaPlaybackOutput({ preview }: { preview: boolean }) {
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
