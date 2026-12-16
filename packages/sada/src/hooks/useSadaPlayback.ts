import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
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
  const state = useSadaPlaybackSelector((next) => next, sessionId);
  const dispatch = useSadaPlaybackDispatch(sessionId);
  const transport = selectTransport(state);
  const seek = selectSeek(state);

  return {
    state,
    dispatch,
    track: transport.track,
    controls: {
      ...transportControls(transport, dispatch),
      seek: seekControls(seek, dispatch),
    },
  };
}

function selectTransport(state: PlaybackState) {
  const track = state.queue[state.index];
  return {
    track,
    status: state.status,
    canPlayNext:
      state.index + 1 < state.queue.length ||
      (Boolean(track) && state.repeat === 'all'),
  };
}

function transportControls(
  { track, status, canPlayNext }: ReturnType<typeof selectTransport>,
  dispatch: ReturnType<typeof useSadaPlaybackDispatch>
) {
  return {
    status,
    toggle: () => dispatch({ type: 'toggle' }),
    previous: track ? () => dispatch({ type: 'previous' }) : undefined,
    next: canPlayNext ? () => dispatch({ type: 'next' }) : undefined,
  };
}

function selectSeek(state: PlaybackState) {
  return {
    position: state.position,
    duration:
      state.status === 'failed'
        ? undefined
        : (state.mediaDuration ?? state.queue[state.index]?.duration),
  };
}

function seekControls(
  { position, duration }: ReturnType<typeof selectSeek>,
  dispatch: ReturnType<typeof useSadaPlaybackDispatch>
) {
  if (!duration) return undefined;
  return {
    position,
    duration,
    onChange: (value: number) => dispatch({ type: 'seek', value }),
  };
}

export function useSadaPlaybackTransport(sessionId?: string) {
  const transport = useSadaPlaybackSelector(selectTransport, sessionId);
  const dispatch = useSadaPlaybackDispatch(sessionId);
  return {
    track: transport.track,
    controls: transportControls(transport, dispatch),
  };
}

export function useSadaPlaybackSeek(sessionId?: string) {
  const duration = useSadaPlaybackSelector(
    (state) => selectSeek(state).duration,
    sessionId
  );
  const position = useSadaPlaybackPosition(sessionId);
  const dispatch = useSadaPlaybackDispatch(sessionId);
  return seekControls({ position, duration }, dispatch);
}

export function useSadaPlaybackPosition(sessionId?: string) {
  const playback = useContext(SadaPlaybackContext);
  const currentSession = useContext(PlaybackSessionContext);
  const session = sessionId ?? currentSession;
  if (!playback) throw new Error('SadaPlaybackProvider is required');
  const [sample, setSample] = useState(() => ({
    playback,
    session,
    position: playback.getSession(session).position,
  }));

  useLayoutEffect(() => {
    let latestPosition = playback.getSession(session).position;
    let idleCallback: number | undefined;
    const requestIdle = window.requestIdleCallback?.bind(window);
    const cancelIdle = window.cancelIdleCallback?.bind(window);
    const cancelProgress = () => {
      if (idleCallback !== undefined) cancelIdle?.(idleCallback);
      idleCallback = undefined;
    };
    const publish = (position: number) => {
      setSample((current) =>
        current.playback === playback &&
        current.session === session &&
        current.position === position
          ? current
          : { playback, session, position }
      );
    };
    publish(latestPosition);
    const unsubscribe = playback.subscribe(session, ({ type }) => {
      const { status, position } = playback.getSession(session);
      // Advancing audio should not interrupt a workspace transition.
      // Explicit seeks and changes of recording still update immediately.
      const advancing =
        status === 'playing' && (type === 'mediaTime' || type === 'tick');
      const changed = position !== latestPosition;
      latestPosition = position;
      if (!advancing || !requestIdle || !cancelIdle) {
        cancelProgress();
        publish(position);
      } else if (changed && idleCallback === undefined) {
        idleCallback = requestIdle(
          () => {
            idleCallback = undefined;
            publish(latestPosition);
          },
          { timeout: 1500 }
        );
      }
    });
    return () => {
      unsubscribe();
      cancelProgress();
    };
  }, [playback, session]);

  return sample.playback === playback && sample.session === session
    ? sample.position
    : playback.getSession(session).position;
}
