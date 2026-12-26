import { describe, expect, it, vi } from 'vitest';
import type {
  PlaybackState,
  Recitation,
  SadaDownloadGroup,
} from '@muminbook/sada';
import {
  downloadGroupProgress,
  offlinePlayback,
  removeDownloadGroup,
  unreferencedRecordings,
  startAndroidDownloads,
  type DownloadStatus,
} from './androidDownloads';

const bridge = vi.hoisted(() => ({
  status: vi.fn(),
  enqueue: vi.fn(),
  beginBatch: vi.fn(),
  endBatch: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { convertFileSrc: (url: string) => url },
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

  it('keeps the current local surah and its position, or clears the selection if it is missing', () => {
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
    expect(offlinePlayback(state, { [two.id]: saved[two.id] })).toMatchObject({
      index: 0,
      position: 10,
      queue: [{ id: two.id, local: true }],
    });
    expect(offlinePlayback(state, { [one.id]: saved[one.id] })).toMatchObject({
      index: 0,
      position: 0,
      queue: [],
      cued: false,
      repeat: 'all',
      volume: 70,
    });
  });

  it('enqueues only missing recordings and preserves the selected network policy', async () => {
    bridge.status.mockResolvedValue({ [one.id]: saved[one.id] });
    bridge.enqueue.mockResolvedValue(undefined);
    const resolve = vi.fn(async () => 'https://example.com/recitation.mp3');
    await startAndroidDownloads([one, two], false, resolve);
    expect(bridge.beginBatch).toHaveBeenCalledWith({
      keys: [one.id, two.id],
      title: 'Sada downloads',
    });
    expect(bridge.endBatch).toHaveBeenCalled();
    expect(resolve).toHaveBeenCalledExactlyOnceWith(two);
    expect(bridge.enqueue).toHaveBeenCalledExactlyOnceWith({
      key: two.id,
      title: two.title,
      url: 'https://example.com/recitation.mp3',
      mobileData: false,
    });
  });

  it('keeps the successful surah queued and finishes the batch when another source fails', async () => {
    bridge.status.mockResolvedValue({});
    bridge.enqueue.mockClear().mockResolvedValue(undefined);
    bridge.endBatch.mockClear();
    const resolve = vi.fn(async (track: Recitation) => {
      if (track.id === two.id) throw new Error('Recording unavailable');
      return 'https://example.com/recitation.mp3';
    });
    await expect(
      startAndroidDownloads([one, two], false, resolve)
    ).rejects.toThrow('Some recordings could not start.');
    expect(bridge.enqueue).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ key: one.id })
    );
    expect(bridge.endBatch).toHaveBeenCalledOnce();
  });
});
