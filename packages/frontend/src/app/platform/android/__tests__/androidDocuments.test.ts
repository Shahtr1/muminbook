import { getNativeDocumentExport } from '@muminbook/web/files/documentExport';
import { beforeEach, expect, it, vi } from 'vitest';
import { configureAndroidDocumentExport } from '../androidDocuments';

const { bridge, notification } = vi.hoisted(() => ({
  bridge: { saveText: vi.fn(), printPdf: vi.fn() },
  notification: {
    requestPermission: vi.fn(),
    progress: vi.fn(),
    finish: vi.fn(),
  },
}));

vi.mock('@capacitor/core', () => ({ registerPlugin: () => bridge }));
vi.mock('../androidDownloadNotifications', () => ({
  androidDownloadNotification: () => notification,
}));

const textExport = { name: 'notes.txt', content: 'Study notes' };

beforeEach(() => {
  vi.clearAllMocks();
  configureAndroidDocumentExport();
});

it.each([
  { saved: true, message: 'Download complete' },
  { saved: false, message: 'Download canceled' },
])(
  'reports the native document save result when saved is $saved',
  async ({ saved, message }) => {
    bridge.saveText.mockResolvedValueOnce({ saved });

    await getNativeDocumentExport()!.saveText(textExport);

    expect(bridge.saveText).toHaveBeenCalledWith(textExport);
    expect(notification.finish).toHaveBeenCalledWith(saved, message);
  }
);

it('reports a failed export and passes the error back to the caller', async () => {
  const error = new Error('Save failed');
  bridge.saveText.mockRejectedValueOnce(error);

  await expect(getNativeDocumentExport()!.saveText(textExport)).rejects.toBe(
    error
  );
  expect(notification.finish).toHaveBeenCalledWith(false);
});

it('passes PDF print requests to the Android bridge', async () => {
  const pdf = { name: 'notes.pdf', html: '<p>Study notes</p>' };

  await getNativeDocumentExport()!.printPdf(pdf);

  expect(bridge.printPdf).toHaveBeenCalledWith(pdf);
});
