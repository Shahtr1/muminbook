import { quranChapterRecordingId } from '@muminbook/web/reading/api/quranRecitations';
import type { Recitation } from '../library/catalog';
import { initialPlayback, repeats, type PlaybackState } from './playback';

export const playbackStoragePrefix = 'muminbook-playback-v1:';

export type ResolvePlaybackAudio = (track: Recitation) => Promise<string>;

// These saved recording sets predate the switch to Quran Foundation's IDs.
const savedRecordingSetIds = new Map([
  ['abdul-basit-murattal', '2'],
  ['al-husary-murattal', '6'],
  ['alafasy-murattal', '7'],
  ['al-minshawi-murattal', '9'],
  ['al-muaiqly-murattal', '159'],
]);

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
  const currentSet =
    savedRecordingSetIds.get(recordingSetId) ??
    (recordingSetId.startsWith('qf-')
      ? recordingSetId.slice(3)
      : recordingSetId);
  if (!resolveAudio || !/^[1-9][0-9]{0,14}$/u.test(currentSet)) return;
  const track = {
    id:
      currentSet === recordingSetId
        ? id
        : quranChapterRecordingId(currentSet, surah),
    surah,
    title,
    arabic,
    reciter,
    duration,
    recordingSetId: currentSet,
  };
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
    track && isTime(value.position)
      ? Math.min(value.position, duration || value.position)
      : 0;

  return {
    ...initialPlayback,
    queue,
    queueReciter:
      typeof value.queueReciter === 'string'
        ? track?.recordingSetId
        : undefined,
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
    const key = `${storagePrefix(accountId)}${session}`;
    if (state === initialPlayback) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(
      key,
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
