import {
  initialPlayback,
  type PlaybackAction,
  type PlaybackState,
} from './playback';
import {
  reducePlaybackSessions,
  type PlaybackSessions,
  type SessionAction,
} from './playbackSessions';

export interface PlaybackSessionChange {
  session: string;
  previous: PlaybackState;
  state: PlaybackState;
}

export class PlaybackStore {
  private state: PlaybackSessions;
  private readonly sessionListeners = new Map<
    string,
    Set<(action: PlaybackAction) => void>
  >();
  private readonly listeners = new Set<
    (changes: readonly PlaybackSessionChange[]) => void
  >();
  private readonly outputListeners = new Set<() => void>();

  constructor(state: PlaybackSessions) {
    this.state = state;
  }

  getSession = (session: string): PlaybackState =>
    this.state.sessions.get(session) ?? initialPlayback;

  getOutput = () => this.state.output;

  updateSessions = (
    update: (
      session: string,
      state: PlaybackState
    ) => PlaybackAction | undefined
  ) => {
    for (const [session, state] of [...this.state.sessions]) {
      const action = update(session, state);
      if (action) this.dispatch({ session, action });
    }
  };

  subscribe = (session: string, listener: (action: PlaybackAction) => void) => {
    const listeners =
      this.sessionListeners.get(session) ??
      new Set<(action: PlaybackAction) => void>();
    listeners.add(listener);
    this.sessionListeners.set(session, listeners);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) this.sessionListeners.delete(session);
    };
  };

  subscribeAll = (
    listener: (changes: readonly PlaybackSessionChange[]) => void
  ) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  subscribeOutput = (listener: () => void) => {
    this.outputListeners.add(listener);
    return () => this.outputListeners.delete(listener);
  };

  dispatch = (action: SessionAction) => {
    const previous = this.state;
    const next = reducePlaybackSessions(previous, action);
    if (next === previous) return;
    this.state = next;
    const changes: PlaybackSessionChange[] = [];
    for (const [session, state] of next.sessions) {
      const lastState = previous.sessions.get(session) ?? initialPlayback;
      if (lastState !== state) {
        changes.push({ session, previous: lastState, state });
        this.sessionListeners
          .get(session)
          ?.forEach((listener) => listener(action.action));
      }
    }
    this.listeners.forEach((listener) => listener(changes));
    if (previous.output !== next.output)
      this.outputListeners.forEach((listener) => listener());
  };
}
