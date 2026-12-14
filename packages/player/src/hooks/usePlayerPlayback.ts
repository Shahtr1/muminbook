import { createContext, useContext } from 'react';
import type { Dispatch } from 'react';
import type { PlaybackAction, PlaybackState } from '../playback';

export const PlayerPlaybackContext = createContext<{
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
} | null>(null);

export function usePlayerPlayback() {
  const playback = useContext(PlayerPlaybackContext);
  if (!playback) throw new Error('PlayerPlaybackProvider is required');
  const { state, dispatch } = playback;
  const track = state.queue[state.index];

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
        track && state.status !== 'failed'
          ? {
              position: state.position,
              duration: track.duration,
              onChange: (value: number) => dispatch({ type: 'seek', value }),
            }
          : undefined,
    },
  };
}
