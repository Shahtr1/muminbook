import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SadaPlaybackProvider, useSadaPlaybackDispatch } from '@muminbook/sada';
import { QuranPlaybackReference } from '../QuranPlaybackReference';

const mocks = vi.hoisted(() => ({
  canNavigateToAyah: vi.fn(() => true),
  navigateToAyah: vi.fn(),
  pending: undefined as { surah: number; ayah: number } | undefined,
}));

vi.mock(
  import('@muminbook/web/reading/api/quranRecitations'),
  async (original) => ({
    ...(await original()),
    chapterRecitation: (recordingSetId: string, surah: number) => ({
      queryKey: ['chapter-recitation', recordingSetId, surah],
      queryFn: async () => ({
        audioUrl: 'https://audio.example.test/2.mp3',
        timings: [
          { ayah: 1, startMs: 0, endMs: 2000 },
          { ayah: 2, startMs: 2000, endMs: 4000 },
        ],
      }),
    }),
  })
);

vi.mock('@muminbook/suhuf', () => ({
  useSuhufRecitationPlayer: () => mocks,
  usePendingSuhufAyah: () => mocks.pending,
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const initial = {
    queue: [
      {
        id: 'suhuf-alafasy-2',
        surah: 2,
        title: 'Al-Baqarah',
        arabic: 'Al-Baqarah',
        reciter: 'Reciter',
        duration: 100,
        recordingSetId: '7',
      },
    ],
    index: 0,
    position: 1,
    origin: 'suhuf-1:book:indopak',
    status: 'paused' as const,
    repeat: 'off' as const,
    volume: 75,
    muted: false,
  };
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(SadaPlaybackProvider, { initial }, children)
    );
  };
}

function AdvancePlayback() {
  const dispatch = useSadaPlaybackDispatch();
  return (
    <button onClick={() => dispatch({ type: 'mediaTime', value: 2.25 })}>
      Advance playback
    </button>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.canNavigateToAyah.mockReturnValue(true);
  mocks.pending = undefined;
});

it('shows the requested ayah while the timing data is loading and prevents navigation to the previous reference', () => {
  mocks.pending = { surah: 2, ayah: 3 };
  render(<QuranPlaybackReference />, { wrapper: createWrapper() });
  expect(
    screen.getByRole('status', { name: 'Loading Surah 2, ayah 3' })
  ).toHaveTextContent('2:3');
  expect(
    screen.queryByRole('button', { name: 'Go to Surah 2, ayah 1' })
  ).not.toBeInTheDocument();
});

it('follows the currently playing ayah from local playback position updates', async () => {
  const wrapper = createWrapper();
  render(
    <>
      <QuranPlaybackReference />
      <AdvancePlayback />
    </>,
    { wrapper }
  );

  const goToAyah = await screen.findByRole('button', {
    name: 'Go to Surah 2, ayah 1',
  });
  expect(goToAyah).toHaveTextContent('2:1');
  fireEvent.click(goToAyah);
  expect(mocks.navigateToAyah).toHaveBeenCalledExactlyOnceWith(
    'suhuf-1:book:indopak',
    2,
    1
  );

  fireEvent.click(screen.getByRole('button', { name: 'Advance playback' }));

  expect(
    await screen.findByRole('button', { name: 'Go to Surah 2, ayah 2' })
  ).toHaveTextContent('2:2');
});

it('keeps the reference as text when this workspace has no matching open Quran tab', async () => {
  mocks.canNavigateToAyah.mockReturnValue(false);
  const wrapper = createWrapper();
  render(<QuranPlaybackReference />, { wrapper });

  expect(await screen.findByText('2:1')).toHaveAttribute(
    'aria-label',
    'Surah 2, ayah 1'
  );
  expect(
    screen.queryByRole('button', { name: 'Go to Surah 2, ayah 1' })
  ).not.toBeInTheDocument();
});
