import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  cancelDownload,
  getSadaDownloadRequests,
  queueSadaDownload,
  startAndroidDownloads,
  waitForSadaDownload,
  type DownloadStatus,
} from '../../../window-apps/sada/androidDownloads';
import {
  loadAndroidSadaRecording,
  prepareAndroidSadaDownloads,
} from '../../../window-apps/sada/androidSadaText';
import {
  getOfflineTransfers,
  saveOfflineEdition,
} from '../../../window-apps/suhuf/androidOfflineBooks';
import { hasAndroidDownloadWork } from '../androidDownloadQueue';
import { writeAndroidReadingData } from '../androidReadingDatabase';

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
vi.mock('../../../window-apps/suhuf/hooks/useAndroidOfflineBooks', () => ({}));
vi.mock('../androidDownloadNotifications', () => ({
  androidDownloadNotification: () => ({
    requestPermission: vi.fn(),
    progress: vi.fn(),
    finish: vi.fn(),
  }),
}));
vi.mock('../androidReadingDatabase', () => ({
  readAndroidReadingData: vi.fn(),
  removeAndroidReadingData: vi.fn(),
  writeAndroidReadingData: vi.fn(async () => {}),
}));

const first = {
  id: 'track:7:1',
  title: 'Al-Fatihah',
  tracks: [
    {
      id: '7:1',
      surah: 1,
      recordingSetId: '7',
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
const chapterUrl = '/books/quran-recitations/7/1';
const chapter = {
  audioUrl: 'https://download.quranicaudio.com/recitation.mp3',
  timings: [{ ayah: 1, startMs: 0, endMs: 1000 }],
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
  api.get.mockImplementation((path: string) =>
    path === chapterUrl ? Promise.resolve(chapter) : revision.promise
  );
  const client = new QueryClient();
  const book = 'indopak';
  expect(hasAndroidDownloadWork()).toBe(false);
  const recording = queueSadaDownload(first, async (signal) => {
    await startAndroidDownloads(
      first.tracks,
      false,
      (track) => loadAndroidSadaRecording(client, track),
      undefined,
      first.id,
      first.title,
      signal
    );
    await waitForSadaDownload(first.tracks);
  });
  expect(hasAndroidDownloadWork()).toBe(true);
  const edition = saveOfflineEdition(book, true);
  const downloadSecond = vi.fn(async () => {});
  const nextRecording = queueSadaDownload(second, downloadSecond);

  await vi.advanceTimersByTimeAsync(2000);
  expect(bridge.endBatch).toHaveBeenCalledOnce();
  expect(getSadaDownloadRequests().get(first.id)?.state).toBe('active');
  expect(getSadaDownloadRequests().get(second.id)?.state).toBe('queued');
  expect(getOfflineTransfers()[book]).toEqual({ queued: true });
  expect(api.get).toHaveBeenCalledExactlyOnceWith(chapterUrl);
  expect(writeAndroidReadingData).toHaveBeenCalledExactlyOnceWith(
    'timings:7:1:',
    chapter.timings
  );
  expect(bridge.enqueue).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ key: '7:1', url: chapter.audioUrl })
  );

  status = { '7:1': { state: 'ready' } };
  await vi.advanceTimersByTimeAsync(1000);
  await recording;
  expect(api.get).toHaveBeenLastCalledWith('/books/offline/indopak/revision');
  expect(getOfflineTransfers()[book]).toEqual({ progress: 0 });
  expect(downloadSecond).not.toHaveBeenCalled();

  revision.resolve({ revision: null });
  await edition;
  await nextRecording;
  expect(downloadSecond).toHaveBeenCalledOnce();
  expect(hasAndroidDownloadWork()).toBe(false);
});

it('still submits audio to Android when optional ayah timings cannot be saved', async () => {
  bridge.status.mockResolvedValue({});
  bridge.enqueue.mockResolvedValue(undefined);
  api.get.mockResolvedValue(chapter);
  vi.mocked(writeAndroidReadingData).mockRejectedValueOnce(
    new Error('Offline reading storage is full')
  );
  const client = new QueryClient();

  await startAndroidDownloads(first.tracks, false, (track) =>
    loadAndroidSadaRecording(client, track)
  );

  expect(bridge.enqueue).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ key: '7:1', url: chapter.audioUrl })
  );
});

it('enqueues a reciter from one size-aware request before loading ayah timings', async () => {
  bridge.status.mockResolvedValue({});
  bridge.enqueue.mockResolvedValue(undefined);
  const files = [
    { surah: 1, audioUrl: chapter.audioUrl, fileSizeBytes: 11_000_000 },
    {
      surah: 2,
      audioUrl: 'https://download.quranicaudio.com/other.mp3',
      fileSizeBytes: 130_000_000,
    },
  ];
  const listPath = '/books/quran-recitations/7';
  api.get.mockImplementation(async (path) =>
    path === listPath ? files : chapter
  );
  const loader = prepareAndroidSadaDownloads(new QueryClient(), true);

  await startAndroidDownloads(
    [...first.tracks, ...second.tracks],
    false,
    loader.resolve
  );
  expect(api.get).toHaveBeenCalledExactlyOnceWith(listPath, expect.anything());
  expect(bridge.enqueue).toHaveBeenCalledWith(
    expect.objectContaining({ key: '7:2', fileSizeBytes: 130_000_000 })
  );
  expect(writeAndroidReadingData).not.toHaveBeenCalled();
  await expect(loader.readTimings(first.tracks[0])).resolves.toEqual(
    chapter.timings
  );
  await expect(loader.readTimings(second.tracks[0])).resolves.toBeUndefined();
});

it.each([false, true])(
  'looks up missing files per surah when bulk lookup fails or returns incomplete data (%s)',
  async (failed) => {
    const listPath = '/books/quran-recitations/7';
    api.get.mockImplementation(async (path) => {
      if (path !== listPath) return chapter;
      if (failed) throw { status: 404 };
      return [];
    });
    const loader = prepareAndroidSadaDownloads(new QueryClient(), true);

    await Promise.all([
      loader.resolve(first.tracks[0]),
      loader.resolve(second.tracks[0]),
    ]);
    expect(api.get.mock.calls.map(([path]) => path)).toEqual([
      listPath,
      chapterUrl,
      '/books/quran-recitations/7/2',
    ]);
    expect(writeAndroidReadingData).toHaveBeenCalledTimes(2);
  }
);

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
