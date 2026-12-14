import { createContext, useContext } from 'react';
import type { Dispatch } from 'react';
import type { PlaybackAction, PlaybackState } from '../playback';

export const SadaPlaybackContext = createContext<{
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
} | null>(null);

export function useSadaPlayback() {
  const playback = useContext(SadaPlaybackContext);
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  const { state, dispatch } = playback;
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
