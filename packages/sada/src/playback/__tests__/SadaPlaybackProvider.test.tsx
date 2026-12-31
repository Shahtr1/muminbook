import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SadaPlaybackProvider } from '../SadaPlaybackProvider';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../hooks/useSadaPlayback';
import { initialPlayback } from '../playback';
import { sampleQueue } from '../../previewCatalog';

it('ignores a late error from the audio element when going to the previous recitation', async () => {
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const queue = sampleQueue.slice(0, 2).map((track) => ({
    ...track,
    loadAudio: async () => `https://example.test/${track.id}.mp3`,
  }));

  function Controls() {
    const dispatch = useSadaPlaybackDispatch();
    const status = useSadaPlaybackSelector((state) => state.status);
    return (
      <>
        <button
          onClick={() => {
            const outgoing = document.querySelector('audio')!;
            dispatch({ type: 'previous' });
            fireEvent.error(outgoing);
          }}
        >
          Previous recitation
        </button>
        <output>{status}</output>
      </>
    );
  }

  const { container, unmount } = render(
    <SadaPlaybackProvider initial={{ ...initialPlayback, queue, index: 1 }}>
      <Controls />
    </SadaPlaybackProvider>
  );
  try {
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Previous recitation' })
      );
    });
    expect(screen.getByText('buffering')).toBeVisible();
    const current = container.querySelector('audio')!;
    expect(current.src).toContain(queue[0].id);
    fireEvent.error(current);
    expect(screen.getByText('failed')).toBeVisible();
  } finally {
    unmount();
    pause.mockRestore();
    warn.mockRestore();
  }
});
