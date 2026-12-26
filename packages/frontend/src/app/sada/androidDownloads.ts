import { Capacitor, registerPlugin } from '@capacitor/core';
import type {
  PlaybackState,
  Recitation,
  SadaDownloadGroup,
} from '@muminbook/sada';

export interface RecordingDownload {
  state: 'ready' | 'active' | 'waiting' | 'failed';
  url?: string;
  progress?: number;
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
  }): Promise<void>;
  pause(): Promise<void>;
  beginBatch(options: { keys: string[]; title: string }): Promise<void>;
  endBatch(): Promise<void>;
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
export const deleteDownload = (key: string) => native.remove({ key });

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
    ? { ...track, local: true, loadAudio: async () => url }
    : undefined;
}

export function downloadGroupProgress(
  group: SadaDownloadGroup,
  status: DownloadStatus,
  preparing: readonly string[] = []
) {
  const { tracks } = group;
  const ready =
    tracks.length > 0 &&
    tracks.every(({ id }) => status[id]?.state === 'ready');
  const downloading = tracks.some(
    ({ id }) =>
      preparing.includes(id) ||
      status[id]?.state === 'active' ||
      status[id]?.state === 'waiting'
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
  group: SadaDownloadGroup,
  everywhere: boolean
) {
  const removed = new Set(everywhere ? group.tracks.map(({ id }) => id) : []);
  return {
    ...library,
    groups: library.groups
      .filter(({ id }) => id !== group.id)
      .map((item) => ({
        ...item,
        tracks: item.tracks.filter(({ id }) => !removed.has(id)),
      }))
      .filter(({ tracks }) => tracks.length > 0),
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
  return native.pause();
}

export const downloadSession = () => accountGeneration;

export async function startAndroidDownloads(
  tracks: readonly Recitation[],
  mobileData: boolean,
  resolve: (track: Recitation) => Promise<string>,
  generation = downloadSession(),
  title = 'Sada downloads'
) {
  const status = await loadDownloadStatus();
  const missing = tracks.filter(({ id }) => {
    const state = status[id]?.state;
    return state === undefined || state === 'failed';
  });
  if (!missing.length || generation !== accountGeneration) return;
  await native.beginBatch({ keys: tracks.map(({ id }) => id), title });
  let cursor = 0;
  let failed = false;
  try {
    await Promise.all(
      Array.from({ length: Math.min(4, missing.length) }, async () => {
        while (cursor < missing.length && generation === accountGeneration) {
          const track = missing[cursor++];
          try {
            const url = await resolve(track);
            if (generation !== accountGeneration) return;
            await native.enqueue({
              key: track.id,
              url,
              title: track.title,
              mobileData,
            });
          } catch {
            failed = true;
          }
        }
      })
    );
  } finally {
    if (generation === accountGeneration) await native.endBatch();
  }
  if (failed && generation === accountGeneration)
    throw new Error('Some recordings could not start. Try again in Downloads.');
}
