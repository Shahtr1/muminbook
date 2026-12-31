import { afterEach, expect, it, vi } from 'vitest';
import { androidDownloadNotification } from '../androidDownloadNotifications';

const bridge = vi.hoisted(() => ({
  request: vi.fn<() => Promise<void>>(),
  show: vi.fn<() => Promise<void>>(),
}));

vi.mock('@capacitor/core', () => ({ registerPlugin: () => bridge }));
vi.mock('../../platform', () => ({ isAndroidApp: true }));

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

it('throttles progress while publishing the terminal state immediately', async () => {
  vi.useFakeTimers();
  const download = androidDownloadNotification('book:example', 'Example book');
  download.progress();
  download.progress(0.15);
  vi.advanceTimersByTime(1000);
  download.progress(0.42);
  download.finish(true);
  await Promise.resolve();

  expect(bridge.show.mock.calls).toEqual([
    [
      {
        key: 'book:example',
        title: 'Example book',
        running: true,
        message: 'Downloading',
        maximum: 0,
        progress: 0,
      },
    ],
    [
      {
        key: 'book:example',
        title: 'Example book',
        running: true,
        message: 'Downloading · 42%',
        maximum: 100,
        progress: 42,
      },
    ],
    [
      {
        key: 'book:example',
        title: 'Example book',
        running: false,
        success: true,
        message: 'Download complete',
      },
    ],
  ]);
});

it('shares a permission request between simultaneous downloads and handles rejection', async () => {
  bridge.request.mockRejectedValueOnce(new Error('Unavailable'));
  const book = androidDownloadNotification('book:example', 'Example book');
  const account = androidDownloadNotification('account-data', 'Account data');

  await Promise.all([book.requestPermission(), account.requestPermission()]);

  expect(bridge.request).toHaveBeenCalledTimes(1);
});
