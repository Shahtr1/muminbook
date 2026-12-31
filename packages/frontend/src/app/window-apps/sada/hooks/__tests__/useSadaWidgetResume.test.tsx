import { act, renderHook, waitFor } from '@testing-library/react';
import type { PlaybackState, Recitation } from '@muminbook/sada';
import { beforeEach, expect, it, vi } from 'vitest';
import { forgetAndroidPlayback } from '../../androidPlayback';
import {
  getSadaWidgetControl,
  stageSadaWidgetControl,
} from '../../sadaWidgetControl';
import { useSadaWidgetResume } from '../useSadaWidgetResume';

const playback = vi.hoisted(() => ({
  state: {} as PlaybackState,
  dispatch: vi.fn(),
  info: vi.fn(),
}));

vi.mock('@muminbook/sada', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@muminbook/sada')>()),
  useSadaPlaybackDispatch: () => playback.dispatch,
  useSadaPlaybackSelector: (select: (state: PlaybackState) => unknown) =>
    select(playback.state),
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ info: playback.info }),
}));
vi.mock('../../androidPlayback', () => ({ forgetAndroidPlayback: vi.fn() }));
vi.mock('../../androidDownloads', () => ({
  androidSavedAudio: (item?: { state: string; url?: string }) =>
    item?.state === 'ready' ? item.url : undefined,
}));

const first: Recitation = {
  id: '7:1',
  surah: 1,
  recordingSetId: '7',
  title: 'Al-Fatihah',
  arabic: '',
  reciter: 'Reciter',
  duration: 30,
};
const second = { ...first, id: '7:2', surah: 2 };
const next = { control: 'next', sessionId: 'study', recordingId: first.id };
type Options = Parameters<typeof useSadaWidgetResume>[0];

beforeEach(() => {
  stageSadaWidgetControl({});
  vi.clearAllMocks();
  playback.state = {
    queue: [first, second],
    index: 0,
    position: 0,
    repeat: 'off',
    status: 'paused',
    volume: 80,
    muted: false,
  };
});

function resume(overrides: Partial<Options> = {}) {
  const onPlay = vi.fn();
  const options: Options = {
    access: 'checking',
    status: {},
    downloadsPending: false,
    onPlay,
    ...overrides,
  };
  const hook = renderHook(useSadaWidgetResume, { initialProps: options });
  return {
    ...hook,
    onPlay,
    update: (changes: Partial<Options>) =>
      hook.rerender({ ...options, ...changes }),
  };
}

it('waits for downloads and startup, then consumes the latest widget command once', () => {
  stageSadaWidgetControl(next);
  const { update, onPlay } = resume({ downloadsPending: true });
  expect(playback.dispatch).not.toHaveBeenCalled();
  update({ downloadsPending: false, access: 'starting' });
  expect(getSadaWidgetControl()).toBeDefined();
  update({ downloadsPending: false, access: 'ready' });
  expect(playback.dispatch).toHaveBeenCalledExactlyOnceWith({ type: 'next' });
  expect(onPlay).toHaveBeenCalledExactlyOnceWith('study');
  update({ access: 'ready' });
  expect(playback.dispatch).toHaveBeenCalledOnce();
  expect(getSadaWidgetControl()).toBeUndefined();
});

it('plays the next downloaded recording offline without waiting for account access', () => {
  stageSadaWidgetControl(next);
  const { onPlay } = resume({
    access: 'offline',
    status: { [second.id]: { state: 'ready', url: 'file:///next.mp3' } },
  });
  expect(playback.dispatch).toHaveBeenCalledExactlyOnceWith({ type: 'next' });
  expect(onPlay).toHaveBeenCalledExactlyOnceWith('study');
});

it('drops a stale command without starting a different recording', async () => {
  const { onPlay } = resume({ access: 'ready' });
  act(() => stageSadaWidgetControl({ ...next, recordingId: 'removed' }));
  await waitFor(() =>
    expect(playback.info).toHaveBeenCalledExactlyOnceWith(
      'This recitation is no longer in the playback queue.'
    )
  );
  expect(forgetAndroidPlayback).toHaveBeenCalledExactlyOnceWith(
    'study',
    'removed'
  );
  expect(onPlay).not.toHaveBeenCalled();
  expect(playback.dispatch).not.toHaveBeenCalled();
});

it('keeps the last recording when the queue has no next entry', async () => {
  playback.state.index = 1;
  stageSadaWidgetControl({ ...next, recordingId: second.id });
  resume({ access: 'ready' });
  await waitFor(() =>
    expect(playback.info).toHaveBeenCalledExactlyOnceWith(
      'There is no next recitation in this queue.'
    )
  );
  expect(forgetAndroidPlayback).not.toHaveBeenCalled();
  expect(playback.dispatch).not.toHaveBeenCalled();
});

it.each([
  ['offline', 'Connect to the internet to play this recitation.'],
  ['guest', 'Log in to play this recitation online.'],
  [
    'unavailable',
    'Sada online is unavailable. Try playback again after reconnecting.',
  ],
] as const)(
  'explains why an uncached recording cannot start when access is %s',
  async (access, message) => {
    stageSadaWidgetControl(next);
    resume({ access });
    await waitFor(() =>
      expect(playback.info).toHaveBeenCalledExactlyOnceWith(message)
    );
    expect(playback.dispatch).not.toHaveBeenCalled();
  }
);
