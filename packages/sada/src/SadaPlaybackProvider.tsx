import { useEffect, useReducer, type ReactNode } from 'react';
import { SadaPlaybackContext } from './hooks/useSadaPlayback';
import { StreamedRecitation } from './components/StreamedRecitation';
import {
  initialPlayback,
  playbackReducer,
  type PlaybackState,
} from './playback';

export function SadaPlaybackProvider({
  children,
  initial = initialPlayback,
}: {
  children: ReactNode;
  initial?: PlaybackState;
}) {
  const [state, dispatch] = useReducer(playbackReducer, initial);
  const track = state.queue[state.index];
  const nextTrack = state.queue[state.index + 1];
  const streamPlaying = Boolean(track?.loadAudio && state.status === 'playing');
  useEffect(() => {
    if (streamPlaying) void nextTrack?.loadAudio?.().catch(() => undefined);
  }, [nextTrack, streamPlaying]);
  useEffect(() => {
    if (track?.loadAudio) return;
    if (state.status === 'buffering') {
      const timer = window.setTimeout(() => dispatch({ type: 'ready' }), 350);
      return () => window.clearTimeout(timer);
    }
    if (state.status === 'playing') {
      const timer = window.setInterval(() => dispatch({ type: 'tick' }), 1000);
      return () => window.clearInterval(timer);
    }
  }, [state.status, track]);

  return (
    <SadaPlaybackContext.Provider value={{ state, dispatch }}>
      {track?.loadAudio && (
        <StreamedRecitation
          key={`${track.id}:${state.mediaRevision}`}
          loadAudio={track.loadAudio}
          state={state}
          dispatch={dispatch}
        />
      )}
      {children}
    </SadaPlaybackContext.Provider>
  );
}
