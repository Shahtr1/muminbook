const pending: Array<() => Promise<void>> = [];
let active = false;

export const hasAndroidDownloadWork = () => active || pending.length > 0;

async function runDownloads() {
  if (active) return;
  active = true;
  try {
    for (let next = pending.shift(); next; next = pending.shift()) {
      await next();
    }
  } finally {
    active = false;
  }
}

export function enqueueAndroidDownload<T>(
  download: () => Promise<T>,
  signal?: AbortSignal
): Promise<T | undefined> {
  if (signal?.aborted) return Promise.resolve(undefined);
  return new Promise((resolve, reject) => {
    const cancel = () => {
      const index = pending.indexOf(run);
      if (index !== -1) pending.splice(index, 1);
      resolve(undefined);
    };
    const run = async () => {
      signal?.removeEventListener('abort', cancel);
      try {
        resolve(await download());
      } catch (error) {
        reject(error);
      }
    };
    signal?.addEventListener('abort', cancel, { once: true });
    pending.push(run);
    queueMicrotask(() => void runDownloads());
  });
}
