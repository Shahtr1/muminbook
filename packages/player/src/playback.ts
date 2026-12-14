import type { Recitation } from './catalog';

export type PlaybackStatus = 'paused' | 'playing' | 'buffering' | 'failed';
export const playbackLabels = {
  paused: 'Paused',
  playing: 'Playing',
  buffering: 'Loading',
  failed: 'Unavailable',
} satisfies Record<PlaybackStatus, string>;
export const repeats = ['off', 'current', 'all'] as const;
export type RepeatMode = (typeof repeats)[number];

export interface PlaybackState {
  queue: readonly Recitation[];
  index: number;
  position: number;
  status: PlaybackStatus;
  repeat: RepeatMode;
  volume: number;
}

export const initialPlayback: PlaybackState = {
  queue: [],
  index: 0,
  position: 0,
  status: 'paused',
  repeat: 'off',
  volume: 75,
};

export type PlaybackAction =
  | { type: 'start'; queue: readonly Recitation[]; index: number }
  | { type: 'select' | 'seek' | 'volume'; value: number }
  | { type: 'repeat'; value: RepeatMode }
  | { type: 'previous' | 'next' | 'toggle' | 'ready' | 'tick' };

export function playbackReducer(
  state: PlaybackState,
  action: PlaybackAction
): PlaybackState {
  const track = state.queue[state.index];
  const select = (index: number): PlaybackState => ({
    ...state,
    index,
    position: 0,
    status: 'buffering',
  });
  const nextIndex =
    state.index + 1 < state.queue.length
      ? state.index + 1
      : state.repeat === 'all'
        ? 0
        : undefined;

  switch (action.type) {
    case 'start':
      return { ...select(action.index), queue: action.queue, repeat: 'off' };
    case 'select':
      return select(action.value);
    case 'seek':
      return track ? { ...state, position: action.value } : state;
    case 'volume':
      return { ...state, volume: action.value };
    case 'repeat':
      return { ...state, repeat: action.value };
    case 'previous':
      return state.position > 3 || state.index === 0
        ? select(state.index)
        : select(state.index - 1);
    case 'next':
      return nextIndex === undefined ? state : select(nextIndex);
    case 'toggle':
      if (!track) return state;
      if (state.status === 'playing' || state.status === 'buffering')
        return { ...state, status: 'paused' };
      return {
        ...state,
        status: state.status === 'failed' ? 'buffering' : 'playing',
        position: state.position === track.duration ? 0 : state.position,
      };
    case 'ready':
      return state.status === 'buffering'
        ? { ...state, status: 'playing' }
        : state;
    case 'tick':
      if (!track || state.status !== 'playing') return state;
      if (state.position + 1 < track.duration)
        return { ...state, position: state.position + 1 };
      if (state.repeat === 'current') return { ...state, position: 0 };
      return nextIndex === undefined
        ? { ...state, position: track.duration, status: 'paused' }
        : select(nextIndex);
  }
}
