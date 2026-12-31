import { registerPlugin } from '@capacitor/core';
import { isAndroidApp } from '../platform';

const notifications = registerPlugin<{
  request(): Promise<void>;
  show(options: {
    key: string;
    title: string;
    message: string;
    maximum?: number;
    progress?: number;
    running: boolean;
    success?: boolean;
  }): Promise<void>;
}>('DownloadNotifications');

let permissionRequest: Promise<void> | undefined;

function requestPermission() {
  if (!isAndroidApp) return Promise.resolve();
  permissionRequest ??= Promise.resolve()
    .then(() => notifications.request())
    .catch(() => undefined)
    .finally(() => {
      permissionRequest = undefined;
    });
  return permissionRequest;
}

export function androidDownloadNotification(key: string, title: string) {
  let lastProgressAt = 0;

  function show(
    options: Omit<Parameters<typeof notifications.show>[0], 'key' | 'title'>
  ) {
    if (isAndroidApp)
      void Promise.resolve()
        .then(() => notifications.show({ key, title, ...options }))
        .catch(() => undefined);
  }

  return {
    requestPermission,
    progress: (fraction?: number) => {
      const now = Date.now();
      if (now - lastProgressAt < 1000) return;
      lastProgressAt = now;
      const percent =
        fraction === undefined
          ? undefined
          : Math.floor(Math.max(0, Math.min(1, fraction)) * 100);
      show({
        running: true,
        message:
          percent === undefined ? 'Downloading' : `Downloading · ${percent}%`,
        maximum: percent === undefined ? 0 : 100,
        progress: percent ?? 0,
      });
    },
    finish: (
      success: boolean,
      message = success ? 'Download complete' : 'Download failed'
    ) => show({ running: false, success, message }),
  };
}
