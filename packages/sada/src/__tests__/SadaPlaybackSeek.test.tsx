import { act, fireEvent, render, screen } from '@testing-library/react';
import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { afterEach, expect, it, vi } from 'vitest';
import { SadaPlaybackProvider } from '../playback/SadaPlaybackProvider';
import { SadaPlaybackSeek } from '../components/SadaPlaybackSeek';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackTransport,
} from '../playback/hooks/useSadaPlayback';
import { initialPlayback, type PlaybackAction } from '../playback/playback';
import { previewRecitations } from '../previewCatalog';

afterEach(() => vi.unstubAllGlobals());

async function stepSlider(slider: HTMLElement, key: string, count = 1) {
  await act(async () => slider.focus());
  for (let step = 0; step < count; step++) {
    await act(async () => {
      fireEvent.keyDown(slider, { key });
    });
  }
}

it('updates the seek control without rerendering the transport on progress', async () => {
  const transportRendered = vi.fn();
  let dispatch!: (action: PlaybackAction) => void;

  function Transport() {
    const { track, controls } = useSadaPlaybackTransport();
    dispatch = useSadaPlaybackDispatch();
    transportRendered();
    return (
      <button onClick={controls.next} disabled={!controls.next}>
        {track?.title}
      </button>
    );
  }

  const [first] = previewRecitations;
  const next = previewRecitations.find(({ surah }) => surah === 2)!;
  render(
    <SadaPlaybackProvider
      initial={{ ...initialPlayback, queue: [first, next] }}
    >
      <Transport />
      <SadaPlaybackSeek />
    </SadaPlaybackProvider>,
    { wrapper: DesignProvider }
  );
  transportRendered.mockClear();

  const seek = await screen.findByRole('slider', { name: 'Playback position' });
  act(() => dispatch({ type: 'mediaTime', value: 10 }));
  expect(seek).toHaveAttribute('aria-valuenow', '10');
  expect(transportRendered).not.toHaveBeenCalled();

  await stepSlider(seek, 'ArrowRight', 10);
  expect(seek).toHaveAttribute('aria-valuenow', '20');
  expect(transportRendered).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: first.title }));
  expect(screen.getByRole('button', { name: next.title })).toBeDisabled();
  expect(seek).toHaveAttribute('aria-valuenow', '0');

  act(() => dispatch({ type: 'failed' }));
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
});

it('coalesces playing progress and lets a seek supersede a pending update', async () => {
  const requestIdle = vi.fn((_callback: IdleRequestCallback) => 1);
  const cancelIdle = vi.fn();
  vi.stubGlobal('requestIdleCallback', requestIdle);
  vi.stubGlobal('cancelIdleCallback', cancelIdle);

  let dispatch!: (action: PlaybackAction) => void;
  function SeekControl() {
    dispatch = useSadaPlaybackDispatch();
    return <SadaPlaybackSeek />;
  }
  const { unmount } = render(
    <SadaPlaybackProvider
      initial={{
        ...initialPlayback,
        queue: [previewRecitations[0]],
        status: 'playing',
      }}
    >
      <SeekControl />
    </SadaPlaybackProvider>,
    { wrapper: DesignProvider }
  );
  const seek = await screen.findByRole('slider', { name: 'Playback position' });
  const deadline = { didTimeout: false, timeRemaining: () => 10 };
  act(() => {
    dispatch({ type: 'mediaTime', value: 3 });
    dispatch({ type: 'mediaTime', value: 4 });
  });
  expect(seek).toHaveAttribute('aria-valuenow', '0');
  expect(requestIdle).toHaveBeenCalledTimes(1);

  act(() => requestIdle.mock.calls[0][0](deadline));
  expect(seek).toHaveAttribute('aria-valuenow', '4');

  act(() => dispatch({ type: 'mediaTime', value: 5 }));
  await stepSlider(seek, 'ArrowRight', 6);
  expect(cancelIdle).toHaveBeenCalledWith(1);
  expect(seek).toHaveAttribute('aria-valuenow', '10');

  cancelIdle.mockClear();
  act(() => dispatch({ type: 'mediaTime', value: 11 }));
  unmount();
  expect(cancelIdle).toHaveBeenCalledWith(1);
});

it('shows hours in long recordings and retains minutes and seconds below one hour', async () => {
  const track = { ...previewRecitations[0], duration: 7264 };
  render(
    <SadaPlaybackProvider
      initial={{ ...initialPlayback, queue: [track], position: 3599 }}
    >
      <SadaPlaybackSeek />
    </SadaPlaybackProvider>,
    { wrapper: DesignProvider }
  );
  const seek = await screen.findByRole('slider', { name: 'Playback position' });
  expect(seek).toHaveAttribute('aria-valuetext', '59:59 of 2:01:04');
  expect(screen.getByText('2:01:04')).toBeVisible();
  await stepSlider(seek, 'ArrowRight');
  expect(seek).toHaveAttribute('aria-valuetext', '1:00:00 of 2:01:04');
  const time = screen.getByRole('button', { name: 'Show time remaining' });
  fireEvent.click(time);
  expect(time).toHaveTextContent('-1:01:04');
  expect(time).toHaveAttribute('aria-pressed', 'true');
  await stepSlider(seek, 'End');
  expect(time).toHaveTextContent('-0:00');
  fireEvent.click(time);
  expect(time).toHaveTextContent('2:01:04');
  expect(time).toHaveAttribute('aria-pressed', 'false');
});
