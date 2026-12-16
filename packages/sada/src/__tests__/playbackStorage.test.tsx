import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { findSadaRecording } from '../catalog';
import { sampleQueue } from '../previewCatalog';
import { useSavePlaybackSessions } from '../hooks/useSavePlaybackSessions';
import { initialPlayback } from '../playback';
import { PlaybackStore } from '../playbackStore';
import {
  loadPlaybackSessions,
  playbackStoragePrefix,
  savePlaybackSession,
} from '../playbackStorage';

beforeEach(() => window.localStorage.clear());

it('upgrades saved sample queues to live audio and preserves the order and settings', async () => {
  const queue = [...sampleQueue].reverse();
  savePlaybackSession('reader', 'sada', {
    ...initialPlayback,
    queue,
    originalQueue: sampleQueue,
    index: 1,
    position: 13,
    status: 'playing',
    queueReciter: queue[0].reciter,
    muted: true,
    volume: 18,
    repeat: 'current',
  });

  expect(loadPlaybackSessions('guest').size).toBe(0);
  const restored = loadPlaybackSessions('reader').get('sada');
  expect(restored).toMatchObject({
    ...initialPlayback,
    queue: queue.map(({ id }) => findSadaRecording(id)),
    originalQueue: sampleQueue.map(({ id }) => findSadaRecording(id)),
    index: 1,
    position: 0,
    queueReciter: queue[0].reciter,
    muted: true,
    volume: 18,
    repeat: 'current',
  });
  await expect(restored?.queue[1].loadAudio?.()).resolves.toMatch(
    /\/113\.mp3$/
  );
});

it('rebinds a stream on demand and keeps other sessions when an entry is damaged', async () => {
  const source = 'https://audio.example.test/quran.mp3';
  const recitation = {
    ...sampleQueue[0],
    id: 'suhuf-alafasy-murattal-112',
    recordingSetId: 'alafasy-murattal',
  };
  const loadAudio = vi.fn(async () => source);
  const resolveAudio = vi.fn(async () => source);
  savePlaybackSession('reader', 'suhuf:one', {
    ...initialPlayback,
    queue: [{ ...recitation, loadAudio }],
    origin: 'one:book:quran',
    status: 'buffering',
    position: 13.25,
    mediaDuration: 28,
    seekRequest: { position: 8 },
  });
  window.localStorage.setItem(
    `${playbackStoragePrefix}reader:suhuf:broken`,
    '{invalid'
  );
  const sessions = loadPlaybackSessions('reader', resolveAudio);
  expect(sessions.size).toBe(1);
  const restored = sessions.get('suhuf:one');
  expect(restored).toMatchObject({
    status: 'paused',
    origin: 'one:book:quran',
    position: 13.25,
    mediaDuration: 28,
  });
  expect(restored?.seekRequest).toBeUndefined();
  expect(loadAudio).not.toHaveBeenCalled();
  expect(resolveAudio).not.toHaveBeenCalled();
  await expect(restored?.queue[0]?.loadAudio?.()).resolves.toBe(source);
  expect(resolveAudio).toHaveBeenCalledWith(recitation);
  expect(
    window.localStorage.getItem(`${playbackStoragePrefix}reader:suhuf:one`)
  ).not.toContain(source);
});

it('flushes current progress on reload without overwriting another tab’s session', () => {
  vi.useFakeTimers();
  try {
    const playing = {
      ...initialPlayback,
      queue: sampleQueue.map(({ id }) => findSadaRecording(id)!),
      status: 'playing' as const,
    };
    const store = new PlaybackStore({
      sessions: new Map([['sada', playing]]),
      output: 'sada',
    });
    const hook = renderHook(() => useSavePlaybackSessions('reader', store));
    savePlaybackSession('reader', 'suhuf:other', {
      ...initialPlayback,
      volume: 30,
    });
    act(() =>
      store.dispatch({
        session: 'sada',
        action: { type: 'mediaTime', value: 3.75 },
      })
    );
    expect(loadPlaybackSessions('reader').get('sada')).toBeUndefined();
    act(() => window.dispatchEvent(new Event('pagehide')));
    const restored = loadPlaybackSessions('reader');
    expect(restored.get('sada')?.position).toBe(3.75);
    expect(restored.get('suhuf:other')?.volume).toBe(30);
    hook.unmount();
  } finally {
    vi.useRealTimers();
  }
});
