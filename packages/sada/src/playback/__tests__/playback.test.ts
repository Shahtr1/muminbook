import { describe, expect, it } from 'vitest';
import { createSadaCatalog } from '../../library/catalog';
import { sampleQueue } from '../../previewCatalog';
import {
  defaultPlaybackSession,
  reducePlaybackSessions,
} from '../playbackSessions';
import { initialPlayback, playbackReducer, shuffledQueue } from '../playback';

it('prunes removed recordings without interrupting the current recording', () => {
  const [first, current] = sampleQueue;
  const playing = {
    ...initialPlayback,
    status: 'playing' as const,
    queue: [first, current],
    originalQueue: [current, first],
    index: 1,
    position: 36,
    mediaRevision: 1,
  };
  expect(
    playbackReducer(playing, {
      type: 'removeRecordings',
      ids: new Set([first.id]),
    })
  ).toEqual({
    ...playing,
    queue: [current],
    originalQueue: [current],
    index: 0,
  });
  expect(
    playbackReducer(playing, {
      type: 'removeRecordings',
      ids: new Set(['unrelated']),
    })
  ).toBe(playing);
});

it('clears active playback when its recording is removed, even with other recordings queued', () => {
  expect(
    playbackReducer(
      {
        ...initialPlayback,
        queue: sampleQueue,
        position: 36,
        status: 'playing',
        volume: 42,
        origin: 'downloads',
        mediaDuration: 90,
      },
      { type: 'removeRecordings', ids: new Set([sampleQueue[0].id]) }
    )
  ).toEqual({ ...initialPlayback, volume: 42 });
});

it('includes a stream URL for each surah in Quran order for every reciter', async () => {
  const sets = [
    { id: '7', name: 'Alafasy', style: null, qiraat: null, beta: false },
    { id: '174', name: 'Dussary', style: null, qiraat: null, beta: true },
  ];
  const recitations = createSadaCatalog(
    sets,
    async (id, surah) => `https://audio.example.test/${id}/${surah}.mp3`
  );
  const reciters = ['Alafasy', 'Dussary · Beta'];
  const surahs = Array.from({ length: 114 }, (_, index) => index + 1);
  for (const reciter of reciters) {
    expect(
      recitations
        .filter((track) => track.reciter === reciter)
        .map((track) => track.surah)
    ).toEqual(surahs);
  }
  expect(new Set(recitations.map((track) => track.id)).size).toBe(
    recitations.length
  );
  const urls = await Promise.all(
    recitations.map((track) => track.loadAudio?.())
  );
  expect(new Set(urls).size).toBe(recitations.length);
  expect(
    urls.every(
      (url) =>
        url?.startsWith('https://audio.example.test/') && url.endsWith('.mp3')
    )
  ).toBe(true);
  expect(recitations.every((track) => track.duration === 0)).toBe(true);
});

it('cues another ayah in the loaded recording without starting the media again', () => {
  const queue = [
    {
      ...sampleQueue[0],
      loadAudio: async () => 'https://audio.example.test/1.mp3',
    },
    sampleQueue[1],
  ];
  const origin = 'suhuf-1:book:indopak';
  const initial = playbackReducer(initialPlayback, {
    type: 'start',
    queue,
    index: 0,
    origin,
  });
  const playing = { ...initial, status: 'playing' as const, mediaDuration: 90 };
  const selected = playbackReducer(playing, {
    type: 'start',
    queue,
    index: 0,
    position: 20,
    paused: true,
    origin,
  });
  expect(selected).toMatchObject({
    status: 'paused',
    position: 20,
    seekRequest: { position: 20 },
    mediaDuration: 90,
    mediaRevision: playing.mediaRevision,
    cued: false,
  });
  const other = playbackReducer(selected, {
    type: 'start',
    queue,
    index: 1,
    position: 0,
    paused: true,
    origin,
  });
  expect(other).toMatchObject({
    index: 1,
    cued: true,
    mediaRevision: (playing.mediaRevision ?? 0) + 1,
  });
});

describe('simulated Quran playback', () => {
  const first = sampleQueue[0];
  const last = sampleQueue.at(-1)!;
  const started = playbackReducer(initialPlayback, {
    type: 'start',
    queue: sampleQueue,
    index: 0,
  });
  const playing = playbackReducer(started, { type: 'ready' });

  it('preserves the queue and position when retrying a failed recording', () => {
    const failed = { ...playing, status: 'failed' as const, position: 8 };
    expect(playbackReducer(failed, { type: 'toggle' })).toEqual({
      ...failed,
      status: 'buffering',
    });
  });

  it('cancels simulated buffering and ignores late readiness', () => {
    const paused = playbackReducer(started, { type: 'toggle' });
    expect(paused.status).toBe('paused');
    expect(playbackReducer(paused, { type: 'ready' })).toBe(paused);
  });

  it('keeps volume separate from position and honors manual queue navigation', () => {
    const turnedDown = playbackReducer(playing, { type: 'volume', value: 20 });
    const sought = playbackReducer(turnedDown, { type: 'seek', value: 8 });
    expect(sought).toMatchObject({ position: 8, volume: 20 });
    expect(playbackReducer(sought, { type: 'previous' })).toMatchObject({
      index: 0,
      position: 0,
      volume: 20,
    });
    const next = playbackReducer(sought, { type: 'next' });
    expect(next).toMatchObject({ index: 1, position: 0, volume: 20 });
    expect(playbackReducer(next, { type: 'previous' }).index).toBe(0);
    const selected = playbackReducer(next, {
      type: 'select',
      value: sampleQueue.length - 1,
    });
    expect(playbackReducer(selected, { type: 'next' })).toBe(selected);
  });

  it('stops after the current recording with repeat off and still allows manual Next', () => {
    expect(
      playbackReducer(
        { ...playing, position: first.duration - 1 },
        { type: 'tick' }
      )
    ).toMatchObject({ index: 0, position: first.duration, status: 'paused' });
    expect(
      playbackReducer(
        { ...playing, position: first.duration },
        { type: 'next' }
      )
    ).toMatchObject({ index: 1, position: 0, status: 'buffering' });
    const end = {
      ...playing,
      index: sampleQueue.length - 1,
      position: last.duration - 1,
    };
    expect(playbackReducer(end, { type: 'tick' })).toMatchObject({
      index: end.index,
      position: last.duration,
      status: 'paused',
    });
  });

  it('loops the selected recording or the queue and resets repeat on a new selection', () => {
    const end = {
      ...playing,
      index: sampleQueue.length - 1,
      position: last.duration - 1,
    };
    const repeatCurrent = playbackReducer(end, {
      type: 'repeat',
      value: 'current',
    });
    const repeatAll = playbackReducer(end, { type: 'repeat', value: 'all' });
    expect(playbackReducer(repeatCurrent, { type: 'tick' })).toMatchObject({
      index: end.index,
      position: 0,
      status: 'playing',
    });
    expect(playbackReducer(repeatAll, { type: 'tick' })).toMatchObject({
      index: 0,
      position: 0,
      status: 'buffering',
    });
    expect(
      playbackReducer(
        { ...repeatAll, index: 0, position: first.duration - 1 },
        { type: 'tick' }
      )
    ).toMatchObject({ index: 1, position: 0, status: 'buffering' });
    expect(
      playbackReducer(repeatAll, { type: 'start', queue: [first], index: 0 })
    ).toMatchObject({ repeat: 'off', index: 0, position: 0 });
  });

  it('shuffles the upcoming order while keeping the active recitation and position', () => {
    const current = { ...playing, position: 8 };
    const queue = shuffledQueue(current.queue, current.index, () => 0);
    expect(queue).toEqual([first, last, sampleQueue[1]]);
    const shuffled = playbackReducer(current, { type: 'shuffle', queue });
    expect(shuffled).toMatchObject({
      index: 0,
      position: 8,
      status: 'playing',
    });
    const next = playbackReducer(shuffled, { type: 'next' });
    expect(next.queue[next.index]).toBe(last);
    const restored = playbackReducer(next, { type: 'shuffle' });
    expect(restored.queue).toBe(sampleQueue);
    expect(restored.queue[restored.index]).toBe(last);
    expect(restored.originalQueue).toBeUndefined();
    expect(
      playbackReducer(shuffled, { type: 'start', queue: [first], index: 0 })
        .originalQueue
    ).toBeUndefined();
  });

  it('restores volume after muting and clears mute when the slider changes', () => {
    const muted = playbackReducer(playing, { type: 'toggleMute' });
    expect(muted).toMatchObject({ muted: true, volume: 75 });
    expect(playbackReducer(muted, { type: 'toggleMute' })).toMatchObject({
      muted: false,
      volume: 75,
    });
    expect(playbackReducer(muted, { type: 'volume', value: 35 })).toMatchObject(
      { muted: false, volume: 35 }
    );
  });
});

describe('streamed recitations', () => {
  const queue = sampleQueue.map((track) => ({
    ...track,
    loadAudio: async () => 'https://audio.example.test/recitation.mp3',
  }));

  it('keeps each session and ignores late media events from a stopped output', () => {
    let state = reducePlaybackSessions(
      { sessions: new Map(), output: defaultPlaybackSession },
      {
        session: 'first-window',
        action: { type: 'start', queue, index: 0, position: 9 },
      }
    );
    state = reducePlaybackSessions(state, {
      session: 'first-window',
      action: { type: 'mediaTime', value: 12.5 },
      fromOutput: true,
    });
    state = reducePlaybackSessions(state, {
      session: 'second-window',
      action: { type: 'start', queue, index: 1 },
    });
    expect(state.output).toBe('second-window');
    expect(state.sessions.get('first-window')).toMatchObject({
      status: 'paused',
      index: 0,
      position: 12.5,
    });
    expect(
      reducePlaybackSessions(state, {
        session: 'first-window',
        action: { type: 'ended' },
        fromOutput: true,
      })
    ).toBe(state);

    state = reducePlaybackSessions(state, {
      session: defaultPlaybackSession,
      action: { type: 'start', queue: sampleQueue, index: 2 },
    });
    expect(state.output).toBe(defaultPlaybackSession);
    expect(state.sessions.get('second-window')).toMatchObject({
      status: 'paused',
      index: 1,
    });
    state = reducePlaybackSessions(state, {
      session: 'first-window',
      action: { type: 'toggle' },
    });
    expect(state.output).toBe('first-window');
    expect(state.sessions.get('first-window')).toMatchObject({
      status: 'playing',
      index: 0,
      position: 12.5,
    });
    expect(state.sessions.get(defaultPlaybackSession)).toMatchObject({
      status: 'paused',
      index: 2,
    });
  });

  it('resumes a failed track from its last position and advances on the media end event', () => {
    const started = playbackReducer(initialPlayback, {
      type: 'start',
      queue,
      index: 0,
      origin: 'suhuf-file',
      position: 12,
    });
    expect(started).toMatchObject({ position: 12, status: 'buffering' });
    const progress = playbackReducer(started, {
      type: 'mediaTime',
      value: 15.5,
    });
    const failed = playbackReducer(progress, { type: 'failed' });
    const retry = playbackReducer(failed, { type: 'toggle' });
    expect(retry).toMatchObject({
      index: 0,
      position: 15.5,
      status: 'buffering',
    });
    const next = playbackReducer(retry, { type: 'ended' });
    expect(next).toMatchObject({
      index: 1,
      position: 0,
      status: 'buffering',
      origin: 'suhuf-file',
    });
    const last = playbackReducer(next, {
      type: 'select',
      value: queue.length - 1,
    });
    expect(playbackReducer(last, { type: 'ended' })).toMatchObject({
      status: 'paused',
      finished: true,
    });
  });
});
