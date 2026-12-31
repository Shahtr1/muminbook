import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SadaPlaybackProvider } from '../../playback/SadaPlaybackProvider';
import { initialPlayback } from '../../playback/playback';
import { useSadaPlaybackDispatch } from '../../playback/hooks/useSadaPlayback';
import {
  useSadaNowPlayingAyah,
  type OfflineSadaText,
} from '../../playback/hooks/useSadaNowPlayingAyah';

const { getReading, getRecording, getSurahs } = vi.hoisted(() => ({
  getReading: vi.fn(),
  getRecording: vi.fn(),
  getSurahs: vi.fn(),
}));
vi.mock('@muminbook/web/reading/api/reading.service', () => ({ getReading }));
vi.mock(
  import('@muminbook/web/reading/api/quranRecitations'),
  async (original) => ({
    ...(await original()),
    chapterRecitation: (set: string, surah: number) => ({
      queryKey: ['quran-chapter-recitation', set, surah],
      queryFn: getRecording,
    }),
  })
);
vi.mock('@muminbook/web/reading/hooks/useSurahs', () => ({
  surahsOptions: { queryKey: ['surahs'], queryFn: getSurahs },
}));

function renderPlayback(
  offlineText?: OfflineSadaText,
  allowOnlineText?: boolean
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderHook(
    () => ({
      ...useSadaNowPlayingAyah('7', 2, offlineText, allowOnlineText),
      dispatch: useSadaPlaybackDispatch(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <SadaPlaybackProvider initial={initialPlayback}>
            {children}
          </SadaPlaybackProvider>
        </QueryClientProvider>
      ),
    }
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  getRecording.mockResolvedValue({
    timings: [
      { ayah: 1, startMs: 0, endMs: 2000 },
      { ayah: 2, startMs: 2000, endMs: 4000 },
    ],
  });
  getSurahs.mockResolvedValue([
    { uuid: 1, totalAyat: 7, _id: 'opening' },
    { uuid: 2, totalAyat: 2, _id: 'cow' },
  ]);
  getReading.mockImplementation(async (source: string) => ({
    data: [8, 9].map((uuid) => ({
      uuid,
      ayahNumber: uuid - 7,
      surahId: 'cow',
      content: { text: `${source} text ${uuid}` },
    })),
  }));
});

afterEach(() => vi.restoreAllMocks());

it.each(['incomplete', 'storage error'] as const)(
  'uses online ayat for a download with %s when signed in',
  async (condition) => {
    const load = vi.fn<OfflineSadaText>();
    if (condition === 'incomplete')
      load.mockResolvedValue({ timings: [], passages: [] });
    else load.mockRejectedValue(new Error('Saved text could not load'));
    const { result } = renderPlayback(load, true);
    await waitFor(() => expect(result.current.passages).toHaveLength(2));
    expect(result.current.current).toBe(1);
    expect(getReading).toHaveBeenCalledTimes(2);
  }
);

it('handles missing timings offline without making web requests', async () => {
  const { result } = renderPlayback(
    vi.fn<OfflineSadaText>().mockResolvedValue({ timings: [], passages: [] })
  );
  await waitFor(() => expect(result.current.unavailable).toBe(true));
  expect(getRecording).not.toHaveBeenCalled();
  expect(getReading).not.toHaveBeenCalled();
});

it('follows downloaded recordings using only local timings and text', async () => {
  const load = vi.fn<OfflineSadaText>().mockResolvedValue({
    timings: [
      { ayah: 1, startMs: 0, endMs: 1000 },
      { ayah: 2, startMs: 1000, endMs: 3000 },
    ],
    passages: [
      { number: 1, arabic: 'first ayah', translation: 'first translation' },
      { number: 2, arabic: 'second ayah', translation: 'second translation' },
    ],
  });
  const { result } = renderPlayback(load);
  await waitFor(() => expect(result.current.current).toBe(1));
  act(() => result.current.dispatch({ type: 'mediaTime', value: 1.5 }));
  expect(result.current.current).toBe(2);
  expect(result.current.passages?.[1]?.translation).toBe('second translation');
  expect(load).toHaveBeenCalledWith('7', 2);
  expect(getRecording).not.toHaveBeenCalled();
  expect(getSurahs).not.toHaveBeenCalled();
  expect(getReading).not.toHaveBeenCalled();
});

it('pairs Quran and Saheeh by canonical ayah and follows seeks within the cached page', async () => {
  const { result } = renderPlayback();
  await waitFor(() =>
    expect(result.current.passages?.[0]).toEqual({
      number: 1,
      arabic: 'indopak text 8',
      translation: 'sahih text 8',
    })
  );
  expect(getReading).toHaveBeenCalledWith(
    'sahih',
    { category: 'translation', afterUuid: 7, limit: 2 },
    expect.any(AbortSignal)
  );
  act(() => result.current.dispatch({ type: 'mediaTime', value: 2 }));
  expect(result.current.current).toBe(2);
  expect(getReading).toHaveBeenCalledTimes(2);
});

it('retries an incomplete pair without displaying mismatched text', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  getReading.mockResolvedValueOnce({ data: [] });
  const { result } = renderPlayback();
  await waitFor(() => expect(result.current.retry).toBeTypeOf('function'));
  expect(result.current.passages).toBeUndefined();
  expect(warn).toHaveBeenCalledWith(
    '[Sada] Could not load synchronized ayah text',
    expect.objectContaining({
      endpoint: '/books/indopak',
      firstAyah: 1,
      requestedAyat: 2,
      reason: 'Expected 2 ayat, received 0',
    })
  );
  act(() => result.current.retry?.());
  await waitFor(() => expect(result.current.passages).toHaveLength(2));
});

it('shows the same complete ayah across its timing segments and intervening pause', async () => {
  getRecording.mockResolvedValue({
    timings: [
      { ayah: 1, startMs: 0, endMs: 800, words: [[1, 0, 800]] },
      { ayah: 1, startMs: 1000, endMs: 1800, words: [[2, 1000, 1800]] },
      { ayah: 2, startMs: 2000, endMs: 4000 },
    ],
  });
  const { result } = renderPlayback();
  await waitFor(() => expect(result.current.passages).toHaveLength(2));
  for (const position of [0.4, 0.9, 1.5]) {
    act(() => result.current.dispatch({ type: 'mediaTime', value: position }));
    expect(result.current.current).toBe(1);
    expect(result.current.passages?.find(({ number }) => number === 1)).toEqual(
      {
        number: 1,
        arabic: 'indopak text 8',
        translation: 'sahih text 8',
      }
    );
  }
  act(() => result.current.dispatch({ type: 'mediaTime', value: 1.9 }));
  expect(result.current.current).toBeUndefined();
  act(() => result.current.dispatch({ type: 'mediaTime', value: 2 }));
  expect(result.current.current).toBe(2);
  expect(getReading).toHaveBeenCalledTimes(2);
});

it('logs the failing edition and HTTP status without logging the response', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  getReading.mockRejectedValueOnce({ status: 401, message: 'Not authorized' });
  renderPlayback();
  await waitFor(() =>
    expect(warn).toHaveBeenCalledWith(
      '[Sada] Could not load synchronized ayah text',
      {
        recordingSetId: '7',
        surah: 2,
        endpoint: '/books/indopak',
        status: 401,
        reason: 'Book text request failed',
        firstAyah: 1,
        requestedAyat: 2,
      }
    )
  );
});

it('does not fetch text for recordings with no timings', async () => {
  getRecording.mockResolvedValue({ timings: [] });
  const { result } = renderPlayback();
  await waitFor(() => expect(result.current.unavailable).toBe(true));
  expect(getReading).not.toHaveBeenCalled();
});
