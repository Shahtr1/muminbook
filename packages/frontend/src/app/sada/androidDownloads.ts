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
import { enqueueAndroidDownload } from '../platform/androidDownloadQueue';
import { removeAndroidSadaTimings } from './androidSadaText';

export interface RecordingDownload {
  state: 'ready' | 'active' | 'waiting' | 'failed';
  url?: string;
  progress?: number;
  duration?: number;
}

export type DownloadStatus = Record<string, RecordingDownload | undefined>;
export interface DeviceLibrary {
  groups: SadaDownloadGroup[];
  mobileData: boolean;
}

const native = registerPlugin<{
  readLibrary(): Promise<{ value?: string }>;
  writeLibrary(options: { value: string }): Promise<void>;
  status(): Promise<DownloadStatus>;
  enqueue(options: {
    key: string;
    url: string;
    title: string;
    mobileData: boolean;
    durationMs?: number;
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

export async function waitForSadaDownload(
  tracks: readonly Recitation[],
  readStatus = loadDownloadStatus
) {
  // The native enqueue call returns as soon as DownloadManager accepts the file.
  let status = await readStatus();
  while (
    tracks.some(({ id }) => {
      const state = status[id]?.state;
      return state === 'active' || state === 'waiting';
    })
  ) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    status = await readStatus();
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
    tracks.every(({ id }) => status[id]?.state === 'ready');
  const downloading = tracks.some(
    ({ id }) =>
      status[id]?.state === 'active' || status[id]?.state === 'waiting'
  );
  const fraction =
    tracks.reduce(
      (sum, { id }) =>
        sum + (status[id]?.state === 'ready' ? 1 : (status[id]?.progress ?? 0)),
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

export function offlinePlayback(
  state: PlaybackState,
  status: DownloadStatus
): PlaybackState {
  const current = state.queue[state.index];
  const queue = state.queue
    .map((track) => localRecitation(track, status))
    .filter((track): track is Recitation => Boolean(track));
  const index = current ? queue.findIndex(({ id }) => id === current.id) : -1;
  return {
    ...state,
    queue: index < 0 ? [] : queue,
    index: Math.max(index, 0),
    originalQueue:
      index < 0
        ? undefined
        : state.originalQueue?.flatMap(
            (track) => localRecitation(track, status) ?? []
          ),
    ...(index < 0 && {
      position: 0,
      cued: false,
      finished: false,
      mediaDuration: undefined,
      origin: undefined,
      queueReciter: undefined,
    }),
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
  resolve: (
    track: Recitation
  ) => Promise<{ audioUrl: string; durationMs?: number | null }>,
  generation = downloadSession(),
  groupId = 'sada',
  title = 'Sada downloads',
  signal?: AbortSignal
) {
  const stopped = () => signal?.aborted || generation !== accountGeneration;
  const status = await loadDownloadStatus();
  const missing = tracks.filter(({ id }) => {
    const state = status[id]?.state;
    return state === undefined || state === 'failed';
  });
  if (stopped() || tracks.every(({ id }) => status[id]?.state === 'ready'))
    return;
  const { token } = await native.beginBatch({
    keys: tracks.map(({ id }) => id),
    title,
    groupId,
  });
  if (!token) return;
  let cursor = 0;
  let failed = false;
  let cancelled = false;
  try {
    await Promise.all(
      Array.from({ length: Math.min(4, missing.length) }, async () => {
        while (cursor < missing.length && !cancelled && !stopped()) {
          const track = missing[cursor++];
          try {
            const audio = await resolveUntilCancelled(resolve(track), signal);
            if (!audio || stopped()) return;
            const result = await native.enqueue({
              key: track.id,
              url: audio.audioUrl,
              title: track.title,
              mobileData,
              durationMs: audio.durationMs ?? undefined,
              groupId,
              token,
            });
            if (result?.cancelled) cancelled = true;
          } catch {
            failed = true;
          }
        }
      })
    );
  } finally {
    await native.endBatch({ groupId, token });
  }
  if (failed && !cancelled && !stopped())
    throw new Error('Some recordings could not start. Try again in Downloads.');
}
