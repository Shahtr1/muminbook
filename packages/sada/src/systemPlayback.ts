import type { PlaybackStore } from './playbackStore';
import type { PlaybackAction } from './playback';

export interface SystemPlaybackState {
  id: number;
  sessionId: string;
  recordingId: string;
  title: string;
  artist: string;
  status: 'playing' | 'buffering' | 'paused';
  position: number;
  duration: number;
  canGoNext: boolean;
}

export type SystemPlaybackCommand = {
  id: number;
  action: 'play' | 'pause' | 'previous' | 'next' | 'seek';
  position?: number;
};

export interface SystemPlayback {
  publish: (state: SystemPlaybackState | null) => void;
  forget?: (sessionId: string, recordingId: string) => void;
  subscribe: (listener: (command: SystemPlaybackCommand) => void) => () => void;
  positionIntervalSeconds?: number;
}

let lastId = 0;

export function connectSystemPlayback(
  store: PlaybackStore,
  output: SystemPlayback
) {
  let previous: ReturnType<PlaybackStore['getSession']> | undefined;
  let session: string | undefined;
  let id = 0;
  let lastPosition = 0;

  const publish = () => {
    const nextSession = store.getOutput();
    const state = store.getSession(nextSession);
    const track = state.queue[state.index];
    const lastTrack = previous?.queue[previous.index];
    const changedTrack =
      session !== nextSession ||
      track !== lastTrack ||
      state.mediaRevision !== previous?.mediaRevision;
    const refreshPosition =
      output.positionIntervalSeconds !== undefined &&
      Math.abs(state.position - lastPosition) >= output.positionIntervalSeconds;
    const changed =
      changedTrack ||
      refreshPosition ||
      state.status !== previous?.status ||
      state.mediaDuration !== previous?.mediaDuration ||
      state.seekRequest !== previous?.seekRequest ||
      state.queue !== previous?.queue ||
      state.repeat !== previous?.repeat ||
      state.cued !== previous?.cued;
    session = nextSession;
    previous = state;
    if (!changed) return;
    if (!track?.loadAudio || state.cued || state.status === 'failed') {
      if (id) output.publish(null);
      id = 0;
      return;
    }
    if (changedTrack || !id) id = ++lastId;
    lastPosition = state.position;
    output.publish({
      id,
      sessionId: nextSession,
      recordingId: track.id,
      title: track.title,
      artist: track.reciter,
      status: state.status,
      position: state.position,
      duration: state.mediaDuration ?? track.duration,
      canGoNext: state.index + 1 < state.queue.length || state.repeat === 'all',
    });
  };

  const unsubscribeStore = store.subscribeAll((changes) => {
    publish();
    for (const { session, previous, state } of changes) {
      if (!output.forget || state.queue === previous.queue) continue;
      const recording = previous.queue[previous.index];
      if (
        recording?.loadAudio &&
        !state.queue.some(({ id }) => id === recording.id)
      )
        output.forget(session, recording.id);
    }
  });
  const unsubscribeCommands = output.subscribe((command) => {
    if (!id || command.id !== id || !session) return;
    const state = store.getSession(session);
    let action: PlaybackAction;
    switch (command.action) {
      case 'play':
        if (state.status !== 'paused') return;
        action = { type: 'toggle' };
        break;
      case 'seek': {
        const duration =
          state.mediaDuration ?? state.queue[state.index]?.duration ?? 0;
        if (
          !duration ||
          command.position === undefined ||
          !Number.isFinite(command.position)
        )
          return;
        action = {
          type: 'seek',
          value: Math.max(0, Math.min(duration, command.position)),
        };
        break;
      }
      case 'next':
      case 'previous':
      case 'pause':
        action = { type: command.action };
        break;
      default:
        return;
    }
    store.dispatch({ session, action, fromOutput: true });
  });
  publish();
  return () => {
    unsubscribeStore();
    unsubscribeCommands();
    if (id) output.publish(null);
  };
}
