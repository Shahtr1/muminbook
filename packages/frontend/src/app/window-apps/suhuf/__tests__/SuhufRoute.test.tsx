import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { quranRecitationCatalog } from '@muminbook/web/reading/api/quranRecitations';
import {
  SadaPlaybackProvider,
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '@muminbook/sada';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import type { Suhuf } from '@muminbook/suhuf';
import { SuhufRoute } from '../SuhufRoute';

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@muminbook/web/transport', () => ({ default: { get: mocks.get } }));
vi.mock('../hooks/useOpenSuhuf', () => ({ useOpenSuhuf: () => vi.fn() }));
vi.mock('../QuranPlaybackReference', () => ({
  QuranPlaybackReference: () => null,
}));

const track = {
  id: '7:2',
  title: 'Al-Baqarah',
  surah: 2,
  arabic: 'البقرة',
  reciter: 'Alafasy',
  duration: 100,
  recordingSetId: '7',
};

vi.mock('@muminbook/suhuf', () => ({
  usePendingSuhufAyah: () => undefined,
  useSuhufPlaybackAppearance: () => undefined,
  Suhuf: (props: ComponentProps<typeof Suhuf>) => (
    <>
      {props.renderHeader?.(<span>Reader actions</span>)}
      <button
        onClick={() =>
          props.recitationPlayer?.start?.(
            [track],
            0,
            5,
            'study:book:indopak',
            true
          )
        }
      >
        Cue study ayah
      </button>
      <button onClick={() => props.onQuranReciterChanged?.('2')}>
        Choose Abdul Basit
      </button>
      <button onClick={() => props.onQuranReciterChanged?.('unknown')}>
        Choose unknown recording
      </button>
      {props.recitationPlayer?.widget}
    </>
  ),
}));

function PlaybackState() {
  const dispatch = useSadaPlaybackDispatch();
  const dispatchOther = useSadaPlaybackDispatch('suhuf:other');
  const recording = useSadaPlaybackSelector(
    (state) => state.queue[state.index]?.id,
    'suhuf:study'
  );
  const sada = useSadaPlaybackSelector((state) => state.queue[state.index]?.id);
  const other = useSadaPlaybackSelector(
    (state) => state.queue[state.index]?.id,
    'suhuf:other'
  );
  return (
    <>
      <button
        onClick={() =>
          dispatch({ type: 'start', queue: [track], index: 0, paused: true })
        }
      >
        Cue standalone Sada
      </button>
      <output aria-label="Suhuf recording">{recording}</output>
      <output aria-label="Sada recording">{sada}</output>
      <button
        onClick={() =>
          dispatchOther({
            type: 'start',
            queue: [track],
            index: 0,
            paused: true,
            origin: 'other:book:indopak',
          })
        }
      >
        Cue another Suhuf
      </button>
      <output aria-label="Other Suhuf recording">{other}</output>
    </>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  mocks.get.mockResolvedValue({
    audioUrl: 'https://example.test/recitation.mp3',
    timings: [],
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('switches the queued Suhuf reciter without replacing standalone Sada playback', async () => {
  const client = new QueryClient();
  client.setQueryData(quranRecitationCatalog.queryKey, [
    { id: '2', name: 'Abdul Basit', style: null, qiraat: null, beta: false },
  ]);
  const header = document.createElement('div');
  header.setAttribute('aria-label', 'Window header');
  document.body.append(header);
  try {
    render(
      <DesignProvider>
        <QueryClientProvider client={client}>
          <SadaPlaybackProvider preview>
            <PlaybackState />
            <MemoryRouter initialEntries={['/suhuf/study']}>
              <Routes>
                <Route element={<Outlet context={{ headerSlot: header }} />}>
                  <Route
                    path="/suhuf/:id"
                    element={<SuhufRoute onSuhufRenamed={vi.fn()} />}
                  />
                </Route>
              </Routes>
            </MemoryRouter>
          </SadaPlaybackProvider>
        </QueryClientProvider>
      </DesignProvider>
    );
    expect(header).toHaveTextContent('Reader actions');
    fireEvent.click(
      screen.getByRole('button', { name: 'Cue standalone Sada' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cue another Suhuf' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cue study ayah' }));
    expect(screen.getByLabelText('Suhuf recording')).toHaveTextContent('7:2');
    fireEvent.click(
      screen.getByRole('button', { name: 'Choose unknown recording' })
    );
    expect(screen.getByLabelText('Suhuf recording')).toHaveTextContent('7:2');
    fireEvent.click(screen.getByRole('button', { name: 'Choose Abdul Basit' }));
    expect(screen.getByLabelText('Suhuf recording')).toHaveTextContent('2:2');
    expect(screen.getByLabelText('Sada recording')).toHaveTextContent('7:2');
    expect(screen.getByLabelText('Other Suhuf recording')).toHaveTextContent(
      '7:2'
    );
  } finally {
    cleanup();
    header.remove();
  }
});
