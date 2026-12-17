import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SadaPlaybackProvider } from '../SadaPlaybackProvider';
import { SadaPlaybackSeek } from '../components/SadaPlaybackSeek';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackTransport,
} from '../hooks/useSadaPlayback';
import { initialPlayback, type PlaybackAction } from '../playback';
import { previewRecitations } from '../previewCatalog';

afterEach(() => vi.unstubAllGlobals());

it('updates the seek control without rerendering the transport on progress', () => {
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
    </SadaPlaybackProvider>
  );
  transportRendered.mockClear();

  const seek = screen.getByRole('slider', { name: 'Playback position' });
  act(() => dispatch({ type: 'mediaTime', value: 10 }));
  expect(seek).toHaveValue('10');
  expect(transportRendered).not.toHaveBeenCalled();

  fireEvent.change(seek, { target: { value: '20' } });
  expect(seek).toHaveValue('20');
  expect(transportRendered).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: first.title }));
  expect(screen.getByRole('button', { name: next.title })).toBeDisabled();
  expect(seek).toHaveValue('0');

  act(() => dispatch({ type: 'failed' }));
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
});

it('coalesces playing progress and lets a seek supersede a pending update', () => {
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
    </SadaPlaybackProvider>
  );
  const seek = screen.getByRole('slider', { name: 'Playback position' });
  const deadline = { didTimeout: false, timeRemaining: () => 10 };
  act(() => {
    dispatch({ type: 'mediaTime', value: 3 });
    dispatch({ type: 'mediaTime', value: 4 });
  });
  expect(seek).toHaveValue('0');
  expect(requestIdle).toHaveBeenCalledTimes(1);

  act(() => requestIdle.mock.calls[0][0](deadline));
  expect(seek).toHaveValue('4');

  act(() => dispatch({ type: 'mediaTime', value: 5 }));
  fireEvent.change(seek, { target: { value: '10' } });
  expect(cancelIdle).toHaveBeenCalledWith(1);
  expect(seek).toHaveValue('10');

  cancelIdle.mockClear();
  act(() => dispatch({ type: 'mediaTime', value: 11 }));
  unmount();
  expect(cancelIdle).toHaveBeenCalledWith(1);
});

it('shows hours in long recordings and retains minutes and seconds below one hour', () => {
  const track = { ...previewRecitations[0], duration: 7264 };
  render(
    <SadaPlaybackProvider
      initial={{ ...initialPlayback, queue: [track], position: 3599 }}
    >
      <SadaPlaybackSeek />
    </SadaPlaybackProvider>
  );
  const seek = screen.getByRole('slider', { name: 'Playback position' });
  expect(seek).toHaveAttribute('aria-valuetext', '59:59 of 2:01:04');
  expect(screen.getByText('2:01:04')).toBeVisible();
  fireEvent.change(seek, { target: { value: '3600' } });
  expect(seek).toHaveAttribute('aria-valuetext', '1:00:00 of 2:01:04');
  const time = screen.getByRole('button', { name: 'Show time remaining' });
  fireEvent.click(time);
  expect(time).toHaveTextContent('-1:01:04');
  expect(time).toHaveAttribute('aria-pressed', 'true');
  fireEvent.change(seek, { target: { value: '7264' } });
  expect(time).toHaveTextContent('-0:00');
  fireEvent.click(time);
  expect(time).toHaveTextContent('2:01:04');
  expect(time).toHaveAttribute('aria-pressed', 'false');
});
