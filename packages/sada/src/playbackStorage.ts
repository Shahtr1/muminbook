import { findSadaRecording, type Recitation } from './catalog';
import { initialPlayback, repeats, type PlaybackState } from './playback';

export const playbackStoragePrefix = 'muminbook-playback-v1:';

export type ResolvePlaybackAudio = (track: Recitation) => Promise<string>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function storagePrefix(accountId: string) {
  return `${playbackStoragePrefix}${encodeURIComponent(accountId)}:`;
}

function saveTrack(track: Recitation) {
  return track.loadAudio
    ? {
        id: track.id,
        surah: track.surah,
        title: track.title,
        arabic: track.arabic,
        reciter: track.reciter,
        duration: track.duration,
        recordingSetId: track.recordingSetId,
      }
    : track.id;
}

function restoreTrack(value: unknown, resolveAudio?: ResolvePlaybackAudio) {
  if (typeof value === 'string') return findSadaRecording(value);
  if (!isRecord(value)) return;
  const { id, surah, title, arabic, reciter, duration, recordingSetId } = value;
  if (
    typeof id !== 'string' ||
    typeof surah !== 'number' ||
    !Number.isInteger(surah) ||
    surah < 1 ||
    surah > 114 ||
    typeof title !== 'string' ||
    typeof arabic !== 'string' ||
    typeof reciter !== 'string' ||
    !isTime(duration) ||
    typeof recordingSetId !== 'string'
  )
    return;
  const sada = findSadaRecording(id);
  if (sada && sada.surah === surah && sada.recordingSetId === recordingSetId)
    return sada;
  if (!resolveAudio) return;
  const track = { id, surah, title, arabic, reciter, duration, recordingSetId };
  return { ...track, loadAudio: () => resolveAudio(track) };
}

function restorePlayback(
  value: unknown,
  resolveAudio?: ResolvePlaybackAudio
): PlaybackState | undefined {
  if (!isRecord(value) || !Array.isArray(value.queue)) return;
  const entries = value.queue.map((item: unknown) =>
    restoreTrack(item, resolveAudio)
  );
  const queue = entries.filter((item) => item !== undefined);
  const index =
    typeof value.index === 'number' && Number.isInteger(value.index)
      ? value.index
      : 0;
  const track = entries[index];
  const legacyRecording = typeof value.queue[index] === 'string';
  const originalQueue = Array.isArray(value.originalQueue)
    ? value.originalQueue
        .map((item: unknown) => restoreTrack(item, resolveAudio))
        .filter((item) => item !== undefined)
    : undefined;
  const mediaDuration =
    track?.loadAudio && isTime(value.mediaDuration)
      ? value.mediaDuration
      : undefined;
  const duration = mediaDuration ?? track?.duration;
  const position =
    track && !legacyRecording && isTime(value.position)
      ? Math.min(value.position, duration || value.position)
      : 0;

  return {
    ...initialPlayback,
    queue,
    queueReciter:
      typeof value.queueReciter === 'string' ? value.queueReciter : undefined,
    originalQueue:
      originalQueue?.length === queue.length && queue.length > 1
        ? originalQueue
        : undefined,
    index: track ? queue.indexOf(track) : 0,
    position,
    repeat:
      repeats.find((mode) => mode === value.repeat) ?? initialPlayback.repeat,
    volume:
      isTime(value.volume) && value.volume <= 100
        ? value.volume
        : initialPlayback.volume,
    muted: value.muted === true,
    origin:
      track && typeof value.origin === 'string' ? value.origin : undefined,
    mediaDuration,
    cued: Boolean(track?.loadAudio),
    finished: Boolean(track && value.finished === true),
  };
}

export function loadPlaybackSessions(
  accountId: string,
  resolveAudio?: ResolvePlaybackAudio
) {
  const sessions = new Map<string, PlaybackState>();
  const prefix = storagePrefix(accountId);
  try {
    const storage = window.localStorage;
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (!key?.startsWith(prefix)) continue;
      try {
        const value: unknown = JSON.parse(storage.getItem(key) ?? 'null');
        const state = restorePlayback(value, resolveAudio);
        if (state) sessions.set(key.slice(prefix.length), state);
      } catch {
        // A damaged entry does not prevent other windows from restoring.
      }
    }
  } catch {
    // Playback can still run when browser storage is unavailable.
  }
  return sessions;
}

export function savePlaybackSession(
  accountId: string,
  session: string,
  state: PlaybackState
) {
  const {
    queue,
    originalQueue,
    queueReciter,
    index,
    position,
    repeat,
    volume,
    muted,
    origin,
    mediaDuration,
    finished,
  } = state;
  try {
    window.localStorage.setItem(
      `${storagePrefix(accountId)}${session}`,
      JSON.stringify({
        queue: queue.map(saveTrack),
        originalQueue: originalQueue?.map(saveTrack),
        queueReciter,
        index,
        position,
        repeat,
        volume,
        muted,
        origin,
        mediaDuration,
        finished,
      })
    );
  } catch {
    // A denied or full storage area does not interrupt the player.
  }
}
