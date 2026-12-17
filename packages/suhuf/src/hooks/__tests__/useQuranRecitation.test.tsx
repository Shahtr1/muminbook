import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useQuranRecitation } from '../useQuranRecitation';

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  setRecitationAyah: vi.fn(),
  fetchQuery: vi.fn(),
  recitationAyah: undefined as number | undefined,
}));

vi.mock('../../SuhufRecitationContext', () => ({
  useSuhufRecitationPlayer: () => ({ start: mocks.start }),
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
    loading: false,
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
