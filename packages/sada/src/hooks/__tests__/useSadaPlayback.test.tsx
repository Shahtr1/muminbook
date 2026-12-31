import { act, fireEvent, render, screen } from '@testing-library/react';
import { startTransition, Suspense, use, useState } from 'react';
import { expect, it, vi } from 'vitest';
import { SadaPlaybackProvider } from '../../playback/SadaPlaybackProvider';
import { initialPlayback } from '../../playback/playback';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../../playback/hooks/useSadaPlayback';

it('keeps the visible session stable when progress arrives during a suspended session switch', async () => {
  const destination = Promise.withResolvers<void>();
  const renderPlaying = vi.fn();
  const renderDestination = vi.fn();

  function TrackStatus({ switching }: { switching: boolean }) {
    const { status } = useSadaPlaybackSelector(
      (state) => ({ status: state.status }),
      switching ? 'destination' : undefined
    );
    if (switching) {
      renderDestination();
      use(destination.promise);
    } else {
      renderPlaying();
    }
    return <output>{status}</output>;
  }

  function Controls() {
    const [switching, setSwitching] = useState(false);
    const dispatch = useSadaPlaybackDispatch();
    return (
      <>
        <button onClick={() => startTransition(() => setSwitching(true))}>
          Switch session
        </button>
        <button onClick={() => dispatch({ type: 'mediaTime', value: 2 })}>
          Advance playback
        </button>
        <Suspense fallback="Opening">
          <TrackStatus switching={switching} />
        </Suspense>
      </>
    );
  }

  render(
    <SadaPlaybackProvider initial={{ ...initialPlayback, status: 'playing' }}>
      <Controls />
    </SadaPlaybackProvider>
  );
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Switch session' }));
  });
  expect(renderDestination).toHaveBeenCalled();
  expect(screen.getByRole('status')).toHaveTextContent('playing');

  renderPlaying.mockClear();
  renderDestination.mockClear();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Advance playback' }));
  });
  expect(renderPlaying).not.toHaveBeenCalled();
  expect(renderDestination).not.toHaveBeenCalled();

  await act(async () => destination.resolve());
  expect(screen.getByRole('status')).toHaveTextContent('paused');
});
