import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react';
import { ReportContext } from '@muminbook/web/ui/windows/hooks/useWindowAudioActivity';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StreamedRecitation } from '../components/StreamedRecitation';
import { initialPlayback, type PlaybackState } from '../playback/playback';

const url = 'https://fixture.example.test/recitation.mp3';
const play = vi.fn<HTMLMediaElement['play']>();
const pause = vi.fn<HTMLMediaElement['pause']>();

beforeEach(() => {
  play.mockReset().mockResolvedValue(undefined);
  pause.mockReset();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderStream(
  initial: Partial<PlaybackState> = {},
  initialLoadAudio = vi.fn(async () => url)
) {
  const dispatch = vi.fn();
  const report = vi.fn();
  let state = { ...initialPlayback, ...initial };
  let loadAudio = initialLoadAudio;
  let recordingId = 'first';
  const view = () => (
    <ReportContext.Provider value={report}>
      <StreamedRecitation
        sessionId="study"
        recordingId={recordingId}
        state={state}
        loadAudio={loadAudio}
        dispatch={dispatch}
      />
    </ReportContext.Provider>
  );
  const rendered = render(view());
  const media = rendered.container.querySelector('audio')!;
  return {
    media,
    dispatch,
    report,
    unmount: rendered.unmount,
    update(next: Partial<PlaybackState>) {
      state = { ...state, ...next };
      rendered.rerender(view());
    },
    changeRecording(next: string, nextLoadAudio: typeof initialLoadAudio) {
      recordingId = next;
      loadAudio = nextLoadAudio;
      rendered.rerender(view());
    },
  };
}

it('seeks to the restored position only after metadata loads and synchronizes media events', async () => {
  const { media, dispatch, update } = renderStream({
    position: 18,
    status: 'playing',
  });
  await waitFor(() => expect(media.src).toBe(url));
  expect(play).not.toHaveBeenCalled();
  Object.defineProperty(media, 'duration', { value: 105 });
  fireEvent.loadedMetadata(media);
  expect(media.currentTime).toBe(18);
  expect(play).toHaveBeenCalledOnce();
  expect(dispatch).toHaveBeenCalledWith({ type: 'mediaDuration', value: 105 });
  update({ seekRequest: { position: 32 } });
  expect(media.currentTime).toBe(32);
  fireEvent.timeUpdate(media);
  fireEvent.waiting(media);
  fireEvent.playing(media);
  fireEvent.ended(media);
  expect(dispatch.mock.calls.slice(-4)).toEqual([
    [{ type: 'mediaTime', value: 32 }],
    [{ type: 'waiting' }],
    [{ type: 'ready' }],
    [{ type: 'ended' }],
  ]);
});

it('reports only audible playback and clears the window indicator after mute, pause, or unmount', async () => {
  const { media, dispatch, report, unmount, update } = renderStream({
    status: 'buffering',
  });
  await waitFor(() => expect(media.src).toBe(url));
  fireEvent.loadedMetadata(media);
  expect(dispatch).not.toHaveBeenCalledWith({
    type: 'mediaDuration',
    value: NaN,
  });
  update({ status: 'playing' });
  expect(report).not.toHaveBeenCalled();
  fireEvent.playing(media);
  expect(report).toHaveBeenLastCalledWith('study', 1);

  update({ muted: true });
  expect(media.muted).toBe(true);
  expect(report).toHaveBeenLastCalledWith('study', -1);
  update({ muted: false, volume: 0 });
  expect(media.volume).toBe(0);
  expect(report).toHaveBeenCalledTimes(2);
  update({ volume: 35 });
  expect(media.volume).toBe(0.35);
  expect(report).toHaveBeenLastCalledWith('study', 1);
  fireEvent.pause(media);
  expect(report).toHaveBeenLastCalledWith('study', -1);
  fireEvent.playing(media);
  update({ status: 'paused' });
  expect(pause).toHaveBeenCalledOnce();
  expect(report).toHaveBeenLastCalledWith('study', -1);
  update({ status: 'playing' });
  unmount();
  expect(pause).toHaveBeenCalledTimes(2);
  expect(report).toHaveBeenLastCalledWith('study', -1);
});

it.each(['resolve', 'reject'] as const)(
  'ignores an old recording request that later %ss',
  async (completion) => {
    const stale = Promise.withResolvers<string>();
    const { media, dispatch, changeRecording } = renderStream(
      {},
      vi.fn(() => stale.promise)
    );
    changeRecording(
      'second',
      vi.fn(async () => url)
    );
    await waitFor(() => expect(media.src).toBe(url));
    await act(async () => {
      if (completion === 'resolve')
        stale.resolve('https://fixture.example.test/old.mp3');
      else stale.reject(new Error('Old recording unavailable'));
    });
    expect(media.src).toBe(url);
    expect(dispatch).not.toHaveBeenCalled();
  }
);

it.each(['request', 'playback', 'media'] as const)(
  'reports active %s failure',
  async (failure) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const loadAudio = vi.fn(async () => {
      if (failure === 'request') throw { code: 'ERR_NETWORK', status: 503 };
      return url;
    });
    if (failure === 'playback')
      play.mockRejectedValue(new DOMException('Blocked', 'NotAllowedError'));
    const { media, dispatch } = renderStream({ status: 'playing' }, loadAudio);
    if (failure !== 'request') {
      await waitFor(() => expect(media.src).toBe(url));
      if (failure === 'playback') fireEvent.loadedMetadata(media);
      else fireEvent.error(media);
    }
    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledExactlyOnceWith({ type: 'failed' })
    );
  }
);
