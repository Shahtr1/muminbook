import { QueryClient } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import API from '../../../transport';
import { chapterRecitation, loadQuranChapterAudio } from '../quranRecitations';

vi.mock('../../../transport', () => ({ default: { get: vi.fn() } }));
beforeEach(() => vi.resetAllMocks());

const recording = {
  audioUrl: 'https://example.test/recitation.mp3',
  timings: [],
};

it('shares an in-flight chapter request between the playback transport and ayah reader', async () => {
  const client = new QueryClient();
  const request = Promise.withResolvers<typeof recording>();
  vi.mocked(API.get).mockReturnValueOnce(request.promise);
  const audio = loadQuranChapterAudio(client, {
    recordingSetId: '7',
    surah: 114,
  });
  const timings = client.fetchQuery(chapterRecitation('7', 114));
  expect(API.get).toHaveBeenCalledExactlyOnceWith(
    '/books/quran-recitations/7/114'
  );
  request.resolve(recording);
  await expect(audio).resolves.toBe(recording.audioUrl);
  await expect(timings).resolves.toEqual(recording);
});

it.each([{ status: 503 }, { code: 'ERR_NETWORK' }])(
  'retries a transient recording failure once (%j)',
  async (failure) => {
    vi.mocked(API.get)
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce(recording);
    const client = new QueryClient();
    await expect(
      loadQuranChapterAudio(client, { recordingSetId: '7', surah: 1 })
    ).resolves.toBe(recording.audioUrl);
    expect(API.get).toHaveBeenCalledTimes(2);
  }
);

it.each([{ status: 404 }, { status: 403 }])(
  'surfaces access failures without retrying (%j)',
  async (failure) => {
    vi.mocked(API.get).mockRejectedValueOnce(failure);
    await expect(
      loadQuranChapterAudio(new QueryClient(), {
        recordingSetId: '7',
        surah: 1,
      })
    ).rejects.toEqual(failure);
    expect(API.get).toHaveBeenCalledOnce();
  }
);

it.each([
  { surah: 1 },
  { recordingSetId: '07', surah: 1 },
  { recordingSetId: '7', surah: 115 },
  { recordingSetId: '7', surah: 1.5 },
])(
  'rejects invalid recording references before requesting audio (%j)',
  async (reference) => {
    await expect(
      loadQuranChapterAudio(new QueryClient(), reference)
    ).rejects.toThrow('Unknown Quran recording');
    expect(API.get).not.toHaveBeenCalled();
  }
);
