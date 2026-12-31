import type { Recitation } from '../library/catalog';

export type PlaybackStatus = 'paused' | 'playing' | 'buffering' | 'failed';
export const playbackFeedback: Partial<Record<PlaybackStatus, string>> = {
  failed: 'Unavailable',
};
export const repeats = ['off', 'all', 'current'] as const;
export type RepeatMode = (typeof repeats)[number];
export const repeatLabels: Record<RepeatMode, string> = {
  off: 'No repeat',
  all: 'Repeat all',
  current: 'Repeat one',
};

export interface PlaybackState {
  queue: readonly Recitation[];
  queueReciter?: string;
  originalQueue?: readonly Recitation[];
  index: number;
  position: number;
  status: PlaybackStatus;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  origin?: string;
  mediaRevision?: number;
  mediaDuration?: number;
  seekRequest?: { position: number };
  finished?: boolean;
  cued?: boolean;
}

export const initialPlayback: PlaybackState = {
  queue: [],
  index: 0,
  position: 0,
  status: 'paused',
  repeat: 'off',
  volume: 75,
  muted: false,
};

export type PlaybackAction =
  | {
      type: 'start';
      queue: readonly Recitation[];
      index: number;
      queueReciter?: string;
      origin?: string;
      position?: number;
      paused?: boolean;
    }
  | { type: 'select' | 'seek' | 'volume'; value: number }
  | { type: 'repeat'; value: RepeatMode }
  | { type: 'removeRecordings'; ids: ReadonlySet<string> }
  | { type: 'shuffle'; queue?: readonly Recitation[] }
  | { type: 'mediaTime' | 'mediaDuration'; value: number }
  | { type: 'ended' | 'failed' | 'waiting' | 'pause' | 'reset' }
  | { type: 'previous' | 'next' | 'toggle' | 'toggleMute' | 'ready' | 'tick' };

export type PlaybackTransportAction = 'previous' | 'next' | 'toggle';

export function playbackTransportIndex(
  { queue, index, position, repeat }: PlaybackState,
  action: PlaybackTransportAction
): number | undefined {
  switch (action) {
    case 'previous':
      return position > 3 || index === 0 ? index : index - 1;
    case 'next':
      return index + 1 < queue.length
        ? index + 1
        : repeat === 'all'
          ? 0
          : undefined;
    case 'toggle':
      return index;
  }
}

export function shuffledQueue(
  queue: readonly Recitation[],
  currentIndex: number,
  random = Math.random
) {
  const upcoming = queue.filter((_, index) => index !== currentIndex);
  for (let index = upcoming.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [upcoming[index], upcoming[other]] = [upcoming[other], upcoming[index]];
  }
  return [queue[currentIndex], ...upcoming];
}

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
    mediaRevision: (state.mediaRevision ?? 0) + 1,
    mediaDuration: undefined,
    seekRequest: undefined,
    finished: false,
    cued: false,
  });
  const nextIndex = playbackTransportIndex(state, 'next');

  switch (action.type) {
    case 'reset':
      return initialPlayback;
    case 'removeRecordings': {
      const keep = ({ id }: Recitation) => !action.ids.has(id);
      if (!track || !state.queue.some((item) => !keep(item))) return state;
      if (!keep(track))
        return {
          ...initialPlayback,
          muted: state.muted,
          volume: state.volume,
        };
      const queue = state.queue.filter(keep);
      return {
        ...state,
        queue,
        index: queue.indexOf(track),
        originalQueue: state.originalQueue?.filter(keep),
      };
    }
    case 'start':
      if (
        action.paused &&
        action.origin &&
        action.origin === state.origin &&
        action.queue === state.queue &&
        action.index === state.index &&
        !state.cued &&
        !state.finished &&
        (state.status === 'paused' || state.status === 'playing')
      ) {
        const position = action.position ?? 0;
        return {
          ...state,
          status: 'paused',
          position,
          seekRequest: { position },
        };
      }
      return {
        ...select(action.index),
        queue: action.queue,
        queueReciter: action.queueReciter,
        repeat: 'off',
        originalQueue: undefined,
        origin: action.origin,
        position: action.position ?? 0,
        ...(action.paused && { status: 'paused', cued: true }),
      };
    case 'select':
      return select(action.value);
    case 'seek':
      return track
        ? {
            ...state,
            position: action.value,
            ...(track.loadAudio && { seekRequest: { position: action.value } }),
          }
        : state;
    case 'volume':
      return { ...state, volume: action.value, muted: false };
    case 'toggleMute':
      return state.volume === 0
        ? { ...state, volume: initialPlayback.volume, muted: false }
        : { ...state, muted: !state.muted };
    case 'repeat':
      return { ...state, repeat: action.value };
    case 'shuffle':
      if (state.originalQueue) {
        return {
          ...state,
          queue: state.originalQueue,
          index: state.originalQueue.findIndex((item) => item.id === track?.id),
          originalQueue: undefined,
        };
      }
      return action.queue && state.queue.length > 1
        ? {
            ...state,
            queue: action.queue,
            index: 0,
            originalQueue: state.queue,
          }
        : state;
    case 'previous':
      return select(playbackTransportIndex(state, 'previous') ?? state.index);
    case 'next':
      return nextIndex === undefined ? state : select(nextIndex);
    case 'pause':
      return state.status === 'playing' || state.status === 'buffering'
        ? { ...state, status: 'paused' }
        : state;
    case 'toggle':
      if (!track) return state;
      if (state.status === 'playing' || state.status === 'buffering')
        return { ...state, status: 'paused' };
      if (track.loadAudio && (state.status === 'failed' || state.finished))
        return {
          ...select(state.index),
          position: state.finished ? 0 : state.position,
        };
      return {
        ...state,
        cued: false,
        status:
          state.status === 'failed' || state.cued ? 'buffering' : 'playing',
        position: state.position === track.duration ? 0 : state.position,
      };
    case 'ready':
      return state.status === 'buffering'
        ? { ...state, status: 'playing' }
        : state;
    case 'mediaTime':
      return { ...state, position: action.value };
    case 'mediaDuration':
      return { ...state, mediaDuration: action.value };
    case 'failed':
      return { ...state, status: 'failed' };
    case 'waiting':
      return state.status === 'playing'
        ? { ...state, status: 'buffering' }
        : state;
    case 'ended':
      if (state.repeat === 'current') return select(state.index);
      return nextIndex === undefined
        ? { ...state, status: 'paused', finished: true }
        : select(nextIndex);
    case 'tick':
      if (!track || state.status !== 'playing') return state;
      if (state.position + 1 < track.duration)
        return { ...state, position: state.position + 1 };
      if (state.repeat === 'current') return { ...state, position: 0 };
      return state.repeat !== 'all' || nextIndex === undefined
        ? { ...state, position: track.duration, status: 'paused' }
        : select(nextIndex);
  }
}
