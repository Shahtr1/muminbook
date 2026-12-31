import { describe, expect, it, vi } from 'vitest';
import type {
  PlaybackState,
  Recitation,
  SadaDownloadGroup,
} from '@muminbook/sada';
import {
  downloadGroupProgress,
  downloadFailureMessage,
  preferDownloadedPlayback,
  removeDownloadGroup,
  unreferencedRecordings,
  startAndroidDownloads,
  shouldRetryAudioTransfer,
  waitForSadaDownload,
  cancelDownload,
  prepareDownload,
  planDownloadRemoval,
  type DownloadStatus,
} from '../androidDownloads';

const bridge = vi.hoisted(() => ({
  status: vi.fn(),
  enqueue: vi.fn(),
  beginBatch: vi.fn(async () => ({ token: 'batch' })),
  endBatch: vi.fn(),
  cancelGroup: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    convertFileSrc: (url: string) => url,
    getPlatform: () => 'android',
    isNativePlatform: () => true,
  },
  registerPlugin: () => bridge,
}));

const one: Recitation = {
  id: '7:1',
  surah: 1,
  recordingSetId: '7',
  title: 'Al-Fatihah',
  arabic: '',
  reciter: 'Alafasy',
  duration: 30,
};
const two = { ...one, id: '7:2', surah: 2, title: 'Al-Baqarah' };
const saved: DownloadStatus = {
  [one.id]: { state: 'ready', url: 'file:///saved.mp3' },
  [two.id]: { state: 'ready', url: 'file:///other.mp3' },
};
const playlist: SadaDownloadGroup = {
  id: 'playlist:test',
  title: 'Reading',
  tracks: [one, two],
};
const individual: SadaDownloadGroup = {
  id: 'track:7:1',
  title: one.title,
  tracks: [one],
};

it('removes recordings from an inferred reciter without deleting playlist membership', () => {
  const reciter = { id: 'reciter:7', title: one.reciter, tracks: [one] };
  const other = {
    id: 'track:6:1',
    title: one.title,
    tracks: [{ ...one, id: '6:1', recordingSetId: '6' }],
  };
  const plan = planDownloadRemoval(
    { groups: [individual, playlist, other], mobileData: false },
    reciter
  );
  expect(plan.inferredReciter).toBe(true);
  expect(plan.files).toEqual([one.id]);
  expect(plan.affectedGroups).toEqual([playlist]);
  expect(plan.next.groups).toEqual([playlist, other]);
});

describe('Android Sada downloads', () => {
  it('marks all groups complete when their recordings are available, including a mixed reciter playlist', () => {
    const other = { ...one, id: '6:1', recordingSetId: '6' };
    const states = {
      ...saved,
      [other.id]: { state: 'ready', url: 'file:///other-reciter.mp3' },
    } satisfies DownloadStatus;
    expect(downloadGroupProgress(individual, states).ready).toBe(true);
    expect(
      downloadGroupProgress({ ...playlist, tracks: [one, other] }, states).ready
    ).toBe(true);
    expect(
      downloadGroupProgress({ ...playlist, id: 'reciter:7' }, states).ready
    ).toBe(true);
    expect(
      downloadGroupProgress(playlist, {
        ...states,
        [two.id]: { state: 'ready' },
      }).ready
    ).toBe(false);
    expect(
      downloadGroupProgress(playlist, {
        [one.id]: saved[one.id],
        [two.id]: { state: 'failed' },
      })
    ).toEqual({
      ready: false,
      downloading: false,
      fraction: 0.5,
    });
  });

  it('removes only recordings without another saved group', () => {
    const library = { groups: [playlist, individual], mobileData: false };
    expect(
      unreferencedRecordings(
        removeDownloadGroup(library, playlist),
        playlist.tracks
      )
    ).toEqual([two.id]);
    const next = removeDownloadGroup(library, individual);
    expect(next.groups[0].tracks).toEqual([one, two]);
    expect(
      downloadGroupProgress(next.groups[0], { [two.id]: saved[two.id] }).ready
    ).toBe(false);
  });

  it('keeps the queue and position while preferring any downloaded recordings', () => {
    const state: PlaybackState = {
      queue: [one, two],
      index: 1,
      position: 10,
      cued: true,
      status: 'paused',
      repeat: 'all',
      volume: 70,
      muted: false,
    };
    const playback = preferDownloadedPlayback(state, {
      [one.id]: saved[one.id],
    });
    expect(playback).toMatchObject({
      ...state,
      queue: [{ ...one, local: true }, two],
    });
    expect(playback.queue[0].loadAudio).toBe(one.loadAudio);
  });

  it('enqueues only missing recordings and preserves the selected network policy', async () => {
    bridge.status.mockResolvedValue({ [one.id]: saved[one.id] });
    bridge.enqueue.mockResolvedValue(undefined);
    const resolve = vi.fn(async () => ({
      audioUrl: 'https://example.com/recitation.mp3',
      durationMs: 12000,
    }));
    await startAndroidDownloads([one, two], false, resolve);
    expect(bridge.beginBatch).toHaveBeenCalledWith({
      keys: [one.id, two.id],
      title: 'Sada downloads',
      groupId: 'sada',
    });
    expect(bridge.endBatch).toHaveBeenCalled();
    expect(resolve).toHaveBeenCalledExactlyOnceWith(two);
    expect(bridge.enqueue).toHaveBeenCalledExactlyOnceWith({
      key: two.id,
      title: two.title,
      url: 'https://example.com/recitation.mp3',
      mobileData: false,
      durationMs: 12000,
      groupId: 'sada',
      token: 'batch',
    });
  });

  it('keeps the successful surah queued and reports the failure for the other surah', async () => {
    bridge.status.mockResolvedValue({});
    bridge.enqueue.mockClear().mockResolvedValue(undefined);
    bridge.endBatch.mockClear();
    const resolve = vi.fn(async (track: Recitation) => {
      if (track.id === two.id) throw { status: 404 };
      return { audioUrl: 'https://example.com/recitation.mp3' };
    });
    await expect(
      startAndroidDownloads([one, two], false, resolve)
    ).resolves.toEqual({
      [two.id]: 'The recitation catalog has no audio for this surah',
    });
    expect(bridge.enqueue).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ key: one.id })
    );
    expect(bridge.endBatch).toHaveBeenCalledOnce();
  });

  it('explains native storage and HTTP transfer failures', () => {
    expect(downloadFailureMessage(1006)).toBe(
      'Not enough storage on this device'
    );
    expect(downloadFailureMessage(403)).toBe('Audio server returned HTTP 403');
    expect(downloadFailureMessage()).toBe(
      'Android could not download the audio'
    );
  });

  it('uses bytes for progress when all file sizes are known', () => {
    const states: DownloadStatus = {
      [one.id]: { ...saved[one.id]!, totalBytes: 100, downloadedBytes: 100 },
      [two.id]: {
        state: 'active',
        progress: 0.1,
        totalBytes: 1000,
        downloadedBytes: 100,
      },
    };
    expect(downloadGroupProgress(playlist, states).fraction).toBeCloseTo(
      200 / 1100
    );
  });

  it.each([408, 429, 503, 1004, 1008])(
    'retries a transient Android transfer error %s',
    (reason) => {
      expect(shouldRetryAudioTransfer({ state: 'failed', reason })).toBe(true);
    }
  );

  it.each([401, 403, 404, 1006, undefined])(
    'leaves permanent or unknown transfer errors visible (%s)',
    (reason) => {
      expect(shouldRetryAudioTransfer({ state: 'failed', reason })).toBe(false);
    }
  );

  it('stops waiting when the user cancels an offline transfer', async () => {
    const cancellation = new AbortController();
    const read = vi.fn(async (): Promise<DownloadStatus> => ({
      [one.id]: { state: 'waiting' },
    }));
    const wait = waitForSadaDownload([one], read, cancellation.signal);
    cancellation.abort();
    await expect(wait).resolves.toBeUndefined();
    expect(read).toHaveBeenCalledOnce();
  });

  it('retries a recording after space reserved for a transfer is released', async () => {
    bridge.status.mockReset().mockResolvedValue({ [one.id]: saved[one.id] });
    bridge.enqueue
      .mockReset()
      .mockRejectedValueOnce({ code: 'SADA_CAPACITY_PENDING' })
      .mockResolvedValueOnce(undefined);
    const resolve = vi.fn(async () => ({
      audioUrl: 'https://example.com/recitation.mp3',
    }));

    await expect(
      startAndroidDownloads([one, two], false, resolve)
    ).resolves.toEqual({});

    expect(bridge.status).toHaveBeenCalledTimes(2);
    expect(bridge.enqueue).toHaveBeenCalledTimes(2);
    expect(
      bridge.enqueue.mock.calls.every(([request]) => request.key === two.id)
    ).toBe(true);
  });

  it('ends the batch when a storage reservation still cannot be made', async () => {
    bridge.status.mockReset().mockResolvedValue({});
    bridge.enqueue
      .mockReset()
      .mockRejectedValue({ code: 'SADA_CAPACITY_PENDING' });
    const resolve = vi.fn(async () => ({
      audioUrl: 'https://example.com/recitation.mp3',
    }));

    await expect(startAndroidDownloads([one], false, resolve)).resolves.toEqual(
      {
        [one.id]: expect.stringContaining('free space'),
      }
    );

    expect(bridge.enqueue).toHaveBeenCalledTimes(2);
    bridge.enqueue.mockReset();
  });

  it('reports actual device storage exhaustion without retrying', async () => {
    bridge.status.mockReset().mockResolvedValue({});
    bridge.enqueue
      .mockReset()
      .mockRejectedValueOnce({ code: 'SADA_STORAGE_FULL' });
    await expect(
      startAndroidDownloads([one], false, async () => ({
        audioUrl: 'https://example.com/recitation.mp3',
      }))
    ).resolves.toEqual({
      [one.id]: expect.stringContaining('free space'),
    });
    expect(bridge.enqueue).toHaveBeenCalledOnce();
  });

  it('cancels the requested group before a pending audio lookup can enqueue anything', async () => {
    bridge.status.mockResolvedValue({});
    bridge.enqueue.mockClear();
    const pending = Promise.withResolvers<{ audioUrl: string }>();
    const resolve = vi.fn(() => pending.promise);
    const preparation = prepareDownload(playlist.id);
    const start = startAndroidDownloads(
      playlist.tracks,
      false,
      resolve,
      undefined,
      playlist.id,
      playlist.title,
      preparation.signal
    );
    await vi.waitFor(() => expect(resolve).toHaveBeenCalled());
    await cancelDownload(playlist);
    await start;
    preparation.finish();
    pending.resolve({ audioUrl: 'https://example.com/recitation.mp3' });
    expect(bridge.cancelGroup).toHaveBeenCalledWith({
      groupId: playlist.id,
      keys: [one.id, two.id],
    });
    expect(bridge.enqueue).not.toHaveBeenCalled();
  });
});
