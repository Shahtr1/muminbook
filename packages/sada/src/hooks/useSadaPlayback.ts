import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useSyncExternalStore,
} from 'react';
import type { PlaybackAction, PlaybackState } from '../playback';
import { defaultPlaybackSession } from '../playbackSessions';
import { PlaybackStore } from '../playbackStore';

export const PlaybackSessionContext = createContext(defaultPlaybackSession);

export const SadaPlaybackContext = createContext<PlaybackStore | null>(null);

function shallowEqual(first: unknown, second: unknown) {
  if (Object.is(first, second)) return true;
  if (
    !first ||
    !second ||
    typeof first !== 'object' ||
    typeof second !== 'object'
  )
    return false;
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);
  return (
    firstKeys.length === secondKeys.length &&
    firstKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(second, key) &&
        Object.is(
          (first as Record<string, unknown>)[key],
          (second as Record<string, unknown>)[key]
        )
    )
  );
}

export function useSadaPlaybackSelector<T>(
  selector: (state: PlaybackState) => T,
  sessionId?: string
) {
  const playback = useContext(SadaPlaybackContext);
  const currentSession = useContext(PlaybackSessionContext);
  const session = sessionId ?? currentSession;
  const selectorRef = useRef(selector);
  const selectedRef = useRef<{ value: T } | undefined>(undefined);
  selectorRef.current = selector;
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  const getSnapshot = useCallback(() => {
    const selected = selectorRef.current(playback.getSession(session));
    if (
      selectedRef.current &&
      shallowEqual(selectedRef.current.value, selected)
    )
      return selectedRef.current.value;
    selectedRef.current = { value: selected };
    return selected;
  }, [playback, session]);
  return useSyncExternalStore(
    useCallback(
      (notify) => playback.subscribe(session, notify),
      [playback, session]
    ),
    getSnapshot,
    getSnapshot
  );
}

export function useSadaPlaybackDispatch(sessionId?: string) {
  const playback = useContext(SadaPlaybackContext);
  const currentSession = useContext(PlaybackSessionContext);
  const session = sessionId ?? currentSession;
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  return useCallback(
    (action: PlaybackAction) => playback.dispatch({ session, action }),
    [playback, session]
  );
}

export function useUpdatePlaybackSessions() {
  const playback = useContext(SadaPlaybackContext);
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  return useCallback(
    (
      update: (
        session: string,
        state: PlaybackState
      ) => PlaybackAction | undefined
    ) => playback.updateSessions(update),
    [playback]
  );
}

export function useSadaPlayback(sessionId?: string) {
  const playback = useContext(SadaPlaybackContext);
  const currentSession = useContext(PlaybackSessionContext);
  const session = sessionId ?? currentSession;
  const state = useSadaPlaybackSelector((next) => next, sessionId);
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  const dispatch = useSadaPlaybackDispatch(session);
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
