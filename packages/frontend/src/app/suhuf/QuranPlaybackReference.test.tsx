import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { SadaPlaybackProvider, useSadaPlaybackDispatch } from '@muminbook/sada';
import { QuranPlaybackReference } from './QuranPlaybackReference';

vi.mock('@muminbook/suhuf', () => ({
  chapterRecitation: (recordingSetId: string, surah: number) => ({
    queryKey: ['chapter-recitation', recordingSetId, surah],
    queryFn: async () => ({
      timings: [
        { ayah: 1, startMs: 0, endMs: 2000 },
        { ayah: 2, startMs: 2000, endMs: 4000 },
      ],
    }),
  }),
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
        recordingSetId: 'alafasy-murattal',
      },
    ],
    index: 0,
    position: 1,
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

it('follows the currently playing ayah from local playback position updates', async () => {
  const wrapper = createWrapper();
  render(
    <>
      <QuranPlaybackReference />
      <AdvancePlayback />
    </>,
    { wrapper }
  );

  expect(await screen.findByText('2:1')).toHaveAttribute(
    'aria-label',
    'Surah 2, ayah 1'
  );

  fireEvent.click(screen.getByRole('button', { name: 'Advance playback' }));

  expect(await screen.findByText('2:2')).toHaveAttribute(
    'aria-label',
    'Surah 2, ayah 2'
  );
});
