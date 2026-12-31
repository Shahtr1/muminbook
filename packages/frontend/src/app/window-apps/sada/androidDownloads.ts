import {
  Capacitor,
  registerPlugin,
  type PluginListenerHandle,
} from '@capacitor/core';
import type {
  PlaybackState,
  Recitation,
  SadaDownloadGroup,
} from '@muminbook/sada';
import { enqueueAndroidDownload } from '../../platform/android/androidDownloadQueue';
import { removeAndroidSadaTimings } from './androidSadaText';

export interface RecordingDownload {
  state: 'ready' | 'active' | 'waiting' | 'failed';
  url?: string;
  progress?: number;
  duration?: number;
  reason?: number;
  downloadedBytes?: number;
  totalBytes?: number;
}

export type DownloadStatus = Record<string, RecordingDownload | undefined>;
type DeviceDownloadGroup = SadaDownloadGroup & {
  startFailures?: Record<string, string>;
};
export interface DeviceLibrary {
  groups: DeviceDownloadGroup[];
  mobileData: boolean;
}

const native = registerPlugin<{
  readLibrary(): Promise<{ value?: string }>;
  writeLibrary(options: { value: string }): Promise<void>;
  status(options?: { keys: string[] }): Promise<DownloadStatus>;
  enqueue(options: {
    key: string;
    url: string;
    title: string;
    mobileData: boolean;
    durationMs?: number;
    fileSizeBytes?: number | null;
    groupId: string;
    token: string;
  }): Promise<{ cancelled?: boolean } | undefined>;
  pause(): Promise<void>;
  beginBatch(options: {
    keys: string[];
    title: string;
    groupId: string;
  }): Promise<{ token?: string }>;
  endBatch(options: { groupId: string; token: string }): Promise<void>;
  cancelGroup(options: { groupId: string; keys: string[] }): Promise<void>;
  addListener(
    event: 'downloadsCancelled',
    callback: () => void
  ): Promise<PluginListenerHandle>;
  remove(options: { key: string }): Promise<void>;
}>('RecitationDownloads');

export const androidDownloadLibraryKey = [
  'android',
  'sada',
  'downloads',
] as const;
export const androidDownloadStatusKey = [
  'android',
  'sada',
  'download-status',
] as const;
export const emptyLibrary: DeviceLibrary = { groups: [], mobileData: false };
export const androidSadaPlaybackProfile = 'android-device';

let libraryWrite: Promise<unknown> = Promise.resolve();
let accountGeneration = 0;
const preparations = new Map<string, AbortController>();
type SadaDownloadRequest = {
  group: SadaDownloadGroup;
  state: 'queued' | 'active';
};
let requests = new Map<string, SadaDownloadRequest>();
const requestListeners = new Set<() => void>();

export const getSadaDownloadRequests = () => requests;

export function subscribeToSadaDownloadRequests(listener: () => void) {
  requestListeners.add(listener);
  return () => {
    requestListeners.delete(listener);
  };
}

function setRequest(id: string, request?: SadaDownloadRequest) {
  requests = new Map(requests);
  if (request) requests.set(id, request);
  else requests.delete(id);
  requestListeners.forEach((listener) => listener());
}

export function queueSadaDownload(
  group: SadaDownloadGroup,
  download: (signal: AbortSignal) => Promise<void>
) {
  if (requests.has(group.id)) return;
  const preparation = prepareDownload(group.id);
  setRequest(group.id, { group, state: 'queued' });
  return enqueueAndroidDownload(async () => {
    setRequest(group.id, { group, state: 'active' });
    await download(preparation.signal);
  }, preparation.signal).finally(() => {
    preparation.finish();
    setRequest(group.id);
  });
}

export function prepareDownload(groupId: string) {
  const controller = new AbortController();
  preparations.get(groupId)?.abort();
  preparations.set(groupId, controller);
  return {
    signal: controller.signal,
    finish() {
      if (preparations.get(groupId) === controller)
        preparations.delete(groupId);
    },
  };
}

export async function cancelDownload(group: SadaDownloadGroup) {
  preparations.get(group.id)?.abort();
  if (requests.get(group.id)?.state === 'queued') return;
  await native.cancelGroup({
    groupId: group.id,
    keys: group.tracks.map(({ id }) => id),
  });
}

export const onAndroidDownloadsCancelled = (callback: () => void) =>
  native.addListener('downloadsCancelled', () => {
    preparations.forEach((controller) => controller.abort());
    callback();
  });

export async function loadDeviceLibrary(): Promise<DeviceLibrary> {
  const { value } = await native.readLibrary();
  return value ? (JSON.parse(value) as DeviceLibrary) : emptyLibrary;
}

export function updateDeviceLibrary(
  update: (library: DeviceLibrary) => DeviceLibrary
) {
  const saved = libraryWrite.then(async () => {
    const next = update(await loadDeviceLibrary());
    await native.writeLibrary({ value: JSON.stringify(next) });
    return next;
  });
  libraryWrite = saved.catch(() => {});
  return saved;
}

export const loadDownloadStatus = () => native.status();
export const loadRecordingDownloadStatus = (keys: string[]) =>
  native.status({ keys });

export async function waitForSadaDownload(
  tracks: readonly Recitation[] | undefined,
  readStatus = loadDownloadStatus,
  signal?: AbortSignal
) {
  // The native enqueue call returns as soon as DownloadManager accepts the file.
  while (!signal?.aborted) {
    const status = await resolveUntilCancelled(readStatus(), signal);
    if (!status) return;
    const recordings = tracks
      ? tracks.map(({ id }) => status[id])
      : Object.values(status);
    if (
      !recordings.some(
        (recording) =>
          recording?.state === 'active' || recording?.state === 'waiting'
      )
    )
      return status;
    await resolveUntilCancelled(
      new Promise((resolve) => setTimeout(resolve, 1000)),
      signal
    );
  }
}

export async function deleteDownload(key: string) {
  await native.remove({ key });
  await removeAndroidSadaTimings(key).catch(() => undefined);
}

export function androidSavedAudio(recording: RecordingDownload | undefined) {
  return recording?.state === 'ready' && recording.url
    ? Capacitor.convertFileSrc(recording.url)
    : undefined;
}

export function downloadFailureMessage(reason?: number) {
  if (reason === 1006) return 'Not enough storage on this device';
  if (reason === 1001 || reason === 1007 || reason === 1009)
    return 'Android could not save the audio file';
  if (reason === 1004 || reason === 1008)
    return 'The audio transfer was interrupted';
  if (reason !== undefined && reason >= 400 && reason <= 599)
    return `Audio server returned HTTP ${reason}`;
  return 'Android could not download the audio';
}

export function shouldRetryAudioTransfer(recording?: RecordingDownload) {
  if (recording?.state !== 'failed' || recording.reason === undefined)
    return false;
  const reason = recording.reason;
  return (
    reason === 408 ||
    reason === 429 ||
    (reason >= 500 && reason <= 599) ||
    reason === 1004 ||
    reason === 1008
  );
}

export function localRecitation(
  track: Recitation,
  status: DownloadStatus
): Recitation | undefined {
  const url = androidSavedAudio(status[track.id]);
  return url
    ? {
        ...track,
        duration: status[track.id]?.duration ?? track.duration,
        local: true,
        loadAudio: async () => url,
      }
    : undefined;
}

export function downloadGroupProgress(
  group: SadaDownloadGroup,
  status: DownloadStatus
) {
  const { tracks } = group;
  const ready =
    tracks.length > 0 &&
    tracks.every(({ id }) => androidSavedAudio(status[id]));
  const downloading = tracks.some(
    ({ id }) =>
      status[id]?.state === 'active' || status[id]?.state === 'waiting'
  );
  const entries = tracks.map(({ id }) => status[id]);
  const totalBytes = entries.reduce(
    (sum, item) => sum + (item?.totalBytes ?? 0),
    0
  );
  const fraction =
    totalBytes > 0 && entries.every((item) => (item?.totalBytes ?? 0) > 0)
      ? entries.reduce(
          (sum, item) =>
            sum + Math.min(item?.downloadedBytes ?? 0, item?.totalBytes ?? 0),
          0
        ) / totalBytes
      : tracks.reduce(
          (sum, { id }) =>
            sum +
            (status[id]?.state === 'ready' ? 1 : (status[id]?.progress ?? 0)),
          0
        ) / Math.max(1, tracks.length);
  return { ready, downloading, fraction };
}

export function removeDownloadGroup(
  library: DeviceLibrary,
  group: SadaDownloadGroup
) {
  return {
    ...library,
    groups: library.groups.filter(({ id }) => id !== group.id),
  };
}

export function unreferencedRecordings(
  library: DeviceLibrary,
  tracks: readonly Recitation[]
) {
  const retained = new Set(
    library.groups.flatMap((group) => group.tracks.map(({ id }) => id))
  );
  return Array.from(new Set(tracks.map(({ id }) => id))).filter(
    (id) => !retained.has(id)
  );
}

export function planDownloadRemoval(
  library: DeviceLibrary,
  group: SadaDownloadGroup
) {
  const owned = library.groups.some(({ id }) => id === group.id);
  const inferredReciter = group.id.startsWith('reciter:') && !owned;
  const removeRecordings = inferredReciter || group.id.startsWith('track:');
  const keys = new Set(group.tracks.map(({ id }) => id));
  const next = removeDownloadGroup(library, group);
  if (removeRecordings) {
    next.groups = next.groups.filter(
      (entry) =>
        !entry.id.startsWith('track:') ||
        !entry.tracks.every(({ id }) => keys.has(id))
    );
  }
  return {
    next,
    inferredReciter,
    files: removeRecordings
      ? [...keys]
      : unreferencedRecordings(next, group.tracks),
    affectedGroups: removeRecordings
      ? next.groups.filter(({ tracks }) =>
          tracks.some(({ id }) => keys.has(id))
        )
      : [],
  };
}

export function preferDownloadedPlayback(
  state: PlaybackState,
  status: DownloadStatus
): PlaybackState {
  const preferDownload = (track: Recitation) => {
    const download = localRecitation(track, status);
    // The restored loader rechecks the file and applies the current online policy.
    return download ? { ...download, loadAudio: track.loadAudio } : track;
  };
  return {
    ...state,
    queue: state.queue.map(preferDownload),
    originalQueue: state.originalQueue?.map(preferDownload),
  };
}

export function pauseAndroidDownloads() {
  accountGeneration++;
  preparations.forEach((controller) => controller.abort());
  return native.pause();
}

export const downloadSession = () => accountGeneration;

function resolveUntilCancelled<T>(request: Promise<T>, signal?: AbortSignal) {
  if (!signal) return request;
  return new Promise<T | undefined>((resolve, reject) => {
    const cancel = () => resolve(undefined);
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
    void request
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', cancel));
  });
}

export async function startAndroidDownloads(
  tracks: readonly Recitation[],
  mobileData: boolean,
  resolve: (track: Recitation) => Promise<{
    audioUrl: string;
    durationMs?: number | null;
    fileSizeBytes?: number | null;
  }>,
  generation = downloadSession(),
  groupId = 'sada',
  title = 'Sada downloads',
  signal?: AbortSignal
) {
  const failures: Record<string, string> = {};
  const stopped = () => signal?.aborted || generation !== accountGeneration;
  const status = await loadDownloadStatus();
  let missing = tracks.filter(({ id }) => {
    const state = status[id]?.state;
    return (
      state === undefined ||
      state === 'failed' ||
      (state === 'ready' && !androidSavedAudio(status[id]))
    );
  });
  if (stopped() || tracks.every(({ id }) => androidSavedAudio(status[id])))
    return failures;
  const { token } = await native.beginBatch({
    keys: tracks.map(({ id }) => id),
    title,
    groupId,
  });
  if (!token) return failures;
  let cancelled = false;
  const storageFull =
    'Not enough free space on this device. Free up storage and retry.';
  try {
    let retrying = false;
    while (missing.length && !cancelled && !stopped()) {
      let cursor = 0;
      const deferred: Recitation[] = [];
      await Promise.all(
        Array.from({ length: Math.min(4, missing.length) }, async () => {
          while (cursor < missing.length && !cancelled && !stopped()) {
            const track = missing[cursor++];
            let audio;
            try {
              audio = await resolveUntilCancelled(resolve(track), signal);
            } catch (error) {
              const status =
                error && typeof error === 'object' && 'status' in error
                  ? error.status
                  : undefined;
              failures[track.id] =
                status === 401 || status === 403
                  ? 'Sign in again to download this recording'
                  : status === 404
                    ? 'The recitation catalog has no audio for this surah'
                    : status === 429
                      ? 'The recitation service is busy. Try again shortly'
                      : 'Could not get the audio from the recitation service';
              continue;
            }
            if (!audio || stopped()) return;
            try {
              const result = await native.enqueue({
                key: track.id,
                url: audio.audioUrl,
                title: track.title,
                mobileData,
                durationMs: audio.durationMs ?? undefined,
                ...(audio.fileSizeBytes && {
                  fileSizeBytes: audio.fileSizeBytes,
                }),
                groupId,
                token,
              });
              if (result?.cancelled) cancelled = true;
            } catch (error) {
              const failure = error as {
                code?: string;
                message?: string;
              } | null;
              if (failure?.code === 'SADA_CAPACITY_PENDING') {
                deferred.push(track);
                continue;
              }
              failures[track.id] =
                failure?.code === 'SADA_STORAGE_FULL' ||
                failure?.message ===
                  "Sada's download storage limit has been reached. Remove a saved recitation to continue." ||
                failure?.message ===
                  'Remove a downloaded recitation to free storage.'
                  ? storageFull
                  : 'Android could not start this audio download';
            }
          }
        })
      );
      if (!deferred.length || cancelled || stopped()) break;
      if (retrying && deferred.length === missing.length) {
        for (const { id } of deferred) failures[id] = storageFull;
        break;
      }
      await waitForSadaDownload(undefined, loadDownloadStatus, signal);
      missing = deferred;
      retrying = true;
    }
  } finally {
    await native.endBatch({ groupId, token });
  }
  return cancelled || stopped() ? {} : failures;
}
