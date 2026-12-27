import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  cancelDownload,
  getSadaDownloadRequests,
  queueSadaDownload,
  startAndroidDownloads,
  waitForSadaDownload,
  type DownloadStatus,
} from '../sada/androidDownloads';
import {
  getOfflineTransfers,
  saveOfflineEdition,
} from '../suhuf/androidOfflineBooks';

const bridge = vi.hoisted(() => ({
  status: vi.fn(),
  enqueue: vi.fn(),
  beginBatch: vi.fn(async () => ({ token: 'batch' })),
  endBatch: vi.fn(),
  cancelGroup: vi.fn(),
}));
const api = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@capacitor/core', () => ({ registerPlugin: () => bridge }));
vi.mock('@muminbook/web/transport', () => ({ default: api }));
vi.mock('../sada/androidSadaText', () => ({}));
vi.mock('./androidDownloadNotifications', () => ({
  androidDownloadNotification: () => ({
    requestPermission: vi.fn(),
    progress: vi.fn(),
    finish: vi.fn(),
  }),
}));
vi.mock('./androidReadingDatabase', () => ({
  readAndroidReadingData: vi.fn(),
  removeAndroidReadingData: vi.fn(),
  writeAndroidReadingData: vi.fn(),
}));

const first = {
  id: 'track:7:1',
  title: 'Al-Fatihah',
  tracks: [
    {
      id: '7:1',
      surah: 1,
      title: 'Al-Fatihah',
      arabic: '',
      reciter: 'Alafasy',
      duration: 30,
    },
  ],
};
const second = {
  ...first,
  id: 'track:7:2',
  title: 'Al-Baqarah',
  tracks: [{ ...first.tracks[0], id: '7:2', surah: 2, title: 'Al-Baqarah' }],
};

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
});

it('waits for the native Sada transfer to finish before starting a queued book and then the next recitation', async () => {
  vi.useFakeTimers();
  let status: DownloadStatus = {};
  bridge.status.mockImplementation(async () => status);
  bridge.enqueue.mockImplementation(async () => {
    status = { '7:1': { state: 'waiting' } };
  });
  const revision = Promise.withResolvers<{ revision: null }>();
  api.get.mockReturnValue(revision.promise);
  const book = 'indopak';
  const recording = queueSadaDownload(first, async (signal) => {
    await startAndroidDownloads(
      first.tracks,
      false,
      async () => ({ audioUrl: 'https://example.com/recitation.mp3' }),
      undefined,
      first.id,
      first.title,
      signal
    );
    await waitForSadaDownload(first.tracks);
  });
  const edition = saveOfflineEdition(book, true);
  const downloadSecond = vi.fn(async () => {});
  const nextRecording = queueSadaDownload(second, downloadSecond);

  await vi.advanceTimersByTimeAsync(2000);
  expect(bridge.endBatch).toHaveBeenCalledOnce();
  expect(getSadaDownloadRequests().get(first.id)?.state).toBe('active');
  expect(getSadaDownloadRequests().get(second.id)?.state).toBe('queued');
  expect(getOfflineTransfers()[book]).toEqual({ queued: true });
  expect(api.get).not.toHaveBeenCalled();

  status = { '7:1': { state: 'ready' } };
  await vi.advanceTimersByTimeAsync(1000);
  await recording;
  expect(api.get).toHaveBeenCalledOnce();
  expect(getOfflineTransfers()[book]).toEqual({ progress: 0 });
  expect(downloadSecond).not.toHaveBeenCalled();

  revision.resolve({ revision: null });
  await edition;
  await nextRecording;
  expect(downloadSecond).toHaveBeenCalledOnce();
});

it('deduplicates a book request, skips a canceled recitation, and continues after a book fails', async () => {
  const revision = Promise.withResolvers<{ revision: null }>();
  api.get
    .mockReturnValueOnce(revision.promise)
    .mockResolvedValue({ revision: null });
  const book = saveOfflineEdition('indopak', true);
  expect(saveOfflineEdition('indopak', true)).toBe(book);
  const canceled = vi.fn(async () => {});
  const recording = queueSadaDownload(second, canceled);
  const nextBook = saveOfflineEdition('sahih', true);

  await cancelDownload(second);
  await recording;
  expect(getSadaDownloadRequests().has(second.id)).toBe(false);
  expect(getOfflineTransfers().sahih).toEqual({ queued: true });
  expect(bridge.cancelGroup).not.toHaveBeenCalled();

  const failure = expect(book).rejects.toThrow('Connection lost');
  revision.reject(new Error('Connection lost'));
  await failure;
  await nextBook;
  expect(canceled).not.toHaveBeenCalled();
  expect(api.get.mock.calls).toEqual([
    ['/books/offline/indopak/revision'],
    ['/books/offline/sahih/revision'],
  ]);
  expect(getOfflineTransfers().indopak).toEqual({ failed: true });
  expect(getOfflineTransfers().sahih).toBeUndefined();
});
