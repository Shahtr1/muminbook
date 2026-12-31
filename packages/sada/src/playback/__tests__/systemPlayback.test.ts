import { expect, it, vi } from 'vitest';
import { initialPlayback } from '../playback';
import { PlaybackStore } from '../playbackStore';
import { sampleQueue } from '../../previewCatalog';
import {
  connectSystemPlayback,
  type SystemPlaybackCommand,
} from '../systemPlayback';

const queue = sampleQueue.slice(0, 2).map((track) => ({
  ...track,
  loadAudio: async () => 'https://example.test/recitation.mp3',
}));

function setup(positionIntervalSeconds?: number) {
  const store = new PlaybackStore({ sessions: new Map(), output: 'sada' });
  const publish = vi.fn();
  const forget = vi.fn();
  let command: (value: SystemPlaybackCommand) => void = () => {};
  const unsubscribe = vi.fn();
  const disconnect = connectSystemPlayback(store, {
    publish,
    forget,
    positionIntervalSeconds,
    subscribe(listener) {
      command = listener;
      return unsubscribe;
    },
  });
  return {
    store,
    publish,
    forget,
    command: (value: SystemPlaybackCommand) => command(value),
    disconnect,
    unsubscribe,
  };
}

it('refreshes elapsed time for an Android adapter without publishing every tick', () => {
  const { store, publish, disconnect } = setup(5);
  const session = 'sada';
  store.dispatch({ session, action: { type: 'start', queue, index: 0 } });
  store.dispatch({ session, action: { type: 'mediaDuration', value: 120 } });
  const size = publish.mock.calls.length;
  store.dispatch({ session, action: { type: 'mediaTime', value: 2 } });
  expect(publish).toHaveBeenCalledTimes(size);
  store.dispatch({ session, action: { type: 'mediaTime', value: 5 } });
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({ position: 5, duration: 120 })
  );
  disconnect();
});

it('publishes the audible session and sends system controls to Sada or Suhuf', () => {
  const { store, publish, command, disconnect, unsubscribe } = setup();
  expect(publish).not.toHaveBeenCalled();

  store.dispatch({
    session: 'sada',
    action: { type: 'start', queue, index: 0 },
  });
  const sada = publish.mock.lastCall![0];
  expect(sada).toMatchObject({
    sessionId: 'sada',
    recordingId: queue[0].id,
    title: queue[0].title,
    artist: queue[0].reciter,
    status: 'buffering',
    canGoNext: true,
  });
  store.dispatch({
    session: 'sada',
    action: { type: 'ready' },
    fromOutput: true,
  });
  command({ id: sada.id, action: 'pause' });
  expect(publish).toHaveBeenLastCalledWith(
    expect.objectContaining({ id: sada.id, status: 'paused' })
  );

  const suhufSession = 'suhuf:workspace';
  store.dispatch({
    session: suhufSession,
    action: { type: 'start', queue, index: 1, position: 12 },
  });
  const suhuf = publish.mock.lastCall![0];
  expect(suhuf).toMatchObject({
    sessionId: suhufSession,
    recordingId: queue[1].id,
    title: queue[1].title,
    position: 12,
    canGoNext: false,
  });
  expect(suhuf.id).not.toBe(sada.id);
  command({ id: sada.id, action: 'pause' });
  expect(store.getSession(suhufSession).status).toBe('buffering');
  command({ id: suhuf.id, action: 'pause' });
  command({ id: suhuf.id, action: 'play' });
  command({ id: suhuf.id, action: 'play' });
  expect(store.getSession(suhufSession).status).toBe('playing');
  expect(store.getSession('sada').status).toBe('paused');

  disconnect();
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(publish).toHaveBeenLastCalledWith(null);
});

it('retains a failed recording for retry and forgets it when the queue is reset', () => {
  const { store, publish, forget, command, disconnect } = setup();
  const session = 'sada';
  store.dispatch({
    session,
    action: { type: 'start', queue, index: 0, paused: true },
  });
  expect(publish).not.toHaveBeenCalled();
  store.dispatch({ session, action: { type: 'toggle' } });
  store.dispatch({ session, action: { type: 'mediaDuration', value: 120 } });
  const { id } = publish.mock.lastCall![0];
  const publishes = publish.mock.calls.length;
  store.dispatch({ session, action: { type: 'mediaTime', value: 9 } });
  command({ id, action: 'seek', position: NaN });
  expect(publish).toHaveBeenCalledTimes(publishes);
  command({ id, action: 'seek', position: 200 });
  expect(store.getSession(session).seekRequest).toEqual({ position: 120 });
  command({ id, action: 'next' });
  const next = publish.mock.lastCall![0];
  expect(next).toMatchObject({ title: queue[1].title, position: 0 });
  expect(next.id).not.toBe(id);
  store.dispatch({ session, action: { type: 'failed' } });
  expect(publish).toHaveBeenLastCalledWith(null);
  expect(forget).not.toHaveBeenCalled();
  store.dispatch({ session, action: { type: 'reset' } });
  expect(store.getSession(session)).toEqual(initialPlayback);
  expect(forget).toHaveBeenCalledExactlyOnceWith(session, queue[1].id);
  disconnect();
});
