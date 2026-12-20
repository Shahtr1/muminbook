import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useQuranRecitation } from '../useQuranRecitation';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  setRecitationAyah: vi.fn(),
  fetchQuery: vi.fn(),
  recitationAyah: undefined as number | undefined,
  playback: undefined as
    { origin: string; surah: number; status: 'playing' } | undefined,
  preferencesLoading: false,
}));

vi.mock('../../SuhufRecitationContext', () => ({
  useSuhufRecitationPlayer: () => ({ start: mocks.start, ...mocks.playback }),
}));
vi.mock('../../SuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({
    suhuf: { _id: 'suhuf-1' },
    surahs: [
      {
        _id: 'fatiha',
        uuid: 1,
        totalAyat: 7,
        transliteration: 'Al-Fatiha',
        name: 'الفاتحة',
      },
      {
        _id: 'baqarah',
        uuid: 2,
        totalAyat: 286,
        transliteration: 'Al-Baqarah',
        name: 'البقرة',
      },
    ],
    recitationAyah: mocks.recitationAyah,
    setRecitationAyah: mocks.setRecitationAyah,
  }),
}));
vi.mock('../useQuranReadingPreferences', () => ({
  useQuranReadingPreferences: () => ({
    recordingSetId: '7',
    loading: mocks.preferencesLoading,
  }),
}));
vi.mock('@muminbook/web/reading/api/quranRecitations', () => ({
  chapterRecitation: (recordingSetId: string, surah: number) => ({
    queryKey: ['chapter-recitation', recordingSetId, surah],
    queryFn: vi.fn(),
  }),
  loadQuranChapterAudio: vi.fn(),
  quranChapterRecordingId: (id: string, surah: number) => `${id}:${surah}`,
}));

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  vi.spyOn(queryClient, 'fetchQuery').mockImplementation(
    mocks.fetchQuery as never
  );
  function wrapper({ children }: { children: ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      children
    );
  }
  return { queryClient, wrapper };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.recitationAyah = undefined;
  mocks.playback = undefined;
  mocks.preferencesLoading = false;
  mocks.fetchQuery.mockResolvedValue({
    timings: [{ ayah: 2, startMs: 32_000, endMs: 40_000 }],
  });
});

it('cues the selected ayah paused and saves its Quran UUID to this Suhuf', async () => {
  const { wrapper } = setup();
  const { result } = renderHook(
    () => useQuranRecitation('book:indopak', 'indopak'),
    { wrapper }
  );

  await act(async () => {
    await result.current.select?.({
      uuid: 9,
      surahId: 'baqarah',
      ayahNumber: 2,
    });
  });

  expect(mocks.setRecitationAyah).toHaveBeenCalledExactlyOnceWith(9);
  expect(mocks.start).toHaveBeenCalledExactlyOnceWith(
    expect.arrayContaining([
      expect.objectContaining({ surah: 1 }),
      expect.objectContaining({ surah: 2 }),
    ]),
    1,
    32,
    'suhuf-1:book:indopak',
    true
  );
});

it('restores the saved Quran ayah as a paused cue when Suhuf reopens', async () => {
  const { wrapper } = setup();
  mocks.recitationAyah = 9;

  renderHook(() => useQuranRecitation('book:indopak', 'indopak'), { wrapper });

  await waitFor(() => {
    expect(mocks.start).toHaveBeenCalledExactlyOnceWith(
      expect.any(Array),
      1,
      32,
      'suhuf-1:book:indopak',
      true
    );
  });
  expect(mocks.setRecitationAyah).not.toHaveBeenCalled();
});

it('keeps an explicit play request playing when preferences finish loading', async () => {
  const { wrapper } = setup();
  mocks.preferencesLoading = true;
  const reader = renderHook(
    () => useQuranRecitation('book:indopak', 'indopak'),
    { wrapper }
  );
  await act(() =>
    reader.result.current.select?.(
      { uuid: 9, surahId: 'baqarah', ayahNumber: 2 },
      false
    )
  );
  expect(mocks.start).not.toHaveBeenCalled();
  mocks.preferencesLoading = false;
  reader.rerender();
  await waitFor(() =>
    expect(mocks.start).toHaveBeenCalledExactlyOnceWith(
      expect.any(Array),
      1,
      32,
      'suhuf-1:book:indopak',
      false
    )
  );
});

it('keeps live recitation ahead of the saved ayah across repeated reopens', async () => {
  const { wrapper } = setup();
  mocks.recitationAyah = 1;
  mocks.playback = {
    origin: 'suhuf-1:book:indopak',
    surah: 2,
    status: 'playing',
  };
  for (let reopen = 0; reopen < 2; reopen++) {
    const reader = renderHook(
      () => useQuranRecitation('book:indopak', 'indopak'),
      { wrapper }
    );
    await act(async () => {});
    reader.unmount();
  }
  expect(mocks.fetchQuery).not.toHaveBeenCalled();
  expect(mocks.start).not.toHaveBeenCalled();
});

it('keeps the latest ayah when an earlier chapter request completes late', async () => {
  const earlier = Promise.withResolvers<{
    timings: { ayah: number; startMs: number }[];
  }>();
  mocks.fetchQuery.mockReturnValueOnce(earlier.promise);
  const { wrapper } = setup();
  const { result } = renderHook(
    () => useQuranRecitation('book:indopak', 'indopak'),
    { wrapper }
  );
  await act(async () => {
    const first = result.current.select?.({
      uuid: 1,
      surahId: 'fatiha',
      ayahNumber: 1,
    });
    await result.current.select?.({
      uuid: 9,
      surahId: 'baqarah',
      ayahNumber: 2,
    });
    earlier.resolve({ timings: [{ ayah: 1, startMs: 0 }] });
    await first;
  });
  expect(mocks.start).toHaveBeenCalledExactlyOnceWith(
    expect.any(Array),
    1,
    32,
    'suhuf-1:book:indopak',
    true
  );
  expect(mocks.setRecitationAyah).toHaveBeenCalledExactlyOnceWith(9);
});

it('does not save or cue a non-opening ayah when its timing is unavailable', async () => {
  mocks.fetchQuery.mockResolvedValueOnce({ timings: [] });
  const { wrapper } = setup();
  const { result } = renderHook(
    () => useQuranRecitation('book:indopak', 'indopak'),
    { wrapper }
  );
  await act(async () => {
    await result.current.select?.({
      uuid: 9,
      surahId: 'baqarah',
      ayahNumber: 2,
    });
  });
  expect(result.current.error).toBe('Playback from this ayah is unavailable.');
  expect(mocks.start).not.toHaveBeenCalled();
  expect(mocks.setRecitationAyah).not.toHaveBeenCalled();
});

it('prefetches only the latest visible chapter after scrolling settles', async () => {
  vi.useFakeTimers();
  try {
    const { queryClient, wrapper } = setup();
    const prefetch = vi
      .spyOn(queryClient, 'prefetchQuery')
      .mockResolvedValue(undefined);
    const store = createReadingPassageStore();
    const show = (surah: number) =>
      store.setPassage({
        uuid: surah === 1 ? 1 : 8,
        ayahNumber: 1,
        divisions: { surah, juz: 1, manzil: 1, ruku: 1, hizb: 1 },
        starts: [],
      });
    const { unmount } = renderHook(
      () => useQuranRecitation('book:indopak', 'indopak', true, store),
      { wrapper }
    );
    act(() => {
      show(1);
      vi.advanceTimersByTime(60);
      show(2);
      vi.advanceTimersByTime(120);
    });
    expect(prefetch).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ queryKey: ['chapter-recitation', '7', 2] })
    );
    act(() => show(1));
    unmount();
    act(() => vi.advanceTimersByTime(120));
    expect(prefetch).toHaveBeenCalledTimes(1);
    expect(mocks.start).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});
