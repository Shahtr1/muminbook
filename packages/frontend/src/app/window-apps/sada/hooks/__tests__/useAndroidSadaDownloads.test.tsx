import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';
import { useAndroidSadaDownloads } from '../useAndroidSadaDownloads';
import type { DownloadStatus } from '../../androidDownloads';

const bridge = vi.hoisted(() => ({
  status: vi.fn(),
  readLibrary: vi.fn(),
  writeLibrary: vi.fn(),
  enqueue: vi.fn(),
  beginBatch: vi.fn(async () => ({ token: 'test-batch' })),
  endBatch: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    convertFileSrc: (path: string) => path,
    getPlatform: () => 'android',
    isNativePlatform: () => true,
  },
  registerPlugin: () => bridge,
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error: vi.fn(), info: vi.fn() }),
}));
vi.mock('@muminbook/web/ui/modals/useModal', () => ({
  useModal: () => ({ confirm: vi.fn() }),
}));
vi.mock('../../androidSadaText', () => ({
  prepareAndroidSadaDownloads: () => ({
    resolve: async () => ({
      audioUrl: 'https://download.quranicaudio.com/test.mp3',
    }),
    readTimings: async () => undefined,
  }),
  saveAndroidSadaTimings: vi.fn(),
}));

it('retries interrupted transfers once and preserves previously saved audio and permanent errors', async () => {
  const tracks = [1, 2, 3, 4].map((surah) => ({
    id: `7:${surah}`,
    surah,
    recordingSetId: '7',
    title: `Surah ${surah}`,
    arabic: '',
    reciter: 'Alafasy',
    duration: 30,
  }));
  const group = { id: 'reciter:7', title: 'Alafasy', tracks };
  const status: DownloadStatus = {
    '7:1': { state: 'ready', url: 'file:///1.mp3' },
  };
  const attempts = new Map<string, number>();
  let library: string | undefined;
  bridge.status.mockImplementation(async () => ({ ...status }));
  bridge.readLibrary.mockImplementation(async () => ({ value: library }));
  bridge.writeLibrary.mockImplementation(async ({ value }) => {
    library = value;
  });
  bridge.enqueue.mockImplementation(async ({ key }) => {
    const attempt = (attempts.get(key) ?? 0) + 1;
    attempts.set(key, attempt);
    status[key] =
      key === '7:2' && attempt === 2
        ? { state: 'ready', url: 'file:///2.mp3' }
        : { state: 'failed', reason: key === '7:3' ? 404 : 503 };
  });
  const client = new QueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useAndroidSadaDownloads(true, true), {
    wrapper,
  });

  act(() => result.current.downloads?.save?.(group));

  await waitFor(() => {
    const [entry] = result.current.downloads?.entries ?? [];
    expect(entry?.failed).toBe(true);
    expect(entry.ready.map(({ id }) => id)).toEqual(['7:1', '7:2']);
    expect(entry.failures).toEqual({
      '7:3': 'Audio server returned HTTP 404',
      '7:4': 'Audio server returned HTTP 503',
    });
  });
  expect([...attempts.entries()].sort()).toEqual([
    ['7:2', 2],
    ['7:3', 1],
    ['7:4', 2],
  ]);
  expect(bridge.beginBatch.mock.calls).toHaveLength(2);
});
