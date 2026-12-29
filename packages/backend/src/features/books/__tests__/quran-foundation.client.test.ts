import { afterEach, expect, it, vi } from 'vitest';
import { createQuranFoundationClient } from '../services/quran-foundation.client.js';
import { parseChapterAudioFiles } from '../services/chapter-recitation.service.js';

const tokenResponse = () =>
  Response.json({ access_token: 'test-access-token' });
const syncPage = (
  nextToken: string | null,
  nextPage: string | null = null,
  mutations: { type: string; resource_group: string }[] = []
) =>
  Response.json({
    sync: {
      has_more: Boolean(nextPage),
      next_page_url: nextPage,
      next_sync_token: nextToken,
      mutations,
    },
  });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('loads download URLs and sizes for a reciter in one request', async () => {
  const payload = {
    audio_files: [
      {
        chapter_id: 1,
        audio_url: '//download.quranicaudio.com/one.mp3',
        file_size: 4000,
        duration: 3000,
      },
      {
        chapter_id: 2,
        audio_url: 'http://download.quranicaudio.com/two.mp3',
        file_size: 5000,
      },
      {
        chapter_id: 3,
        audio_url: 'https://download.quranicaudio.com/three.mp3',
        file_size: 0,
      },
      {
        chapter_id: 115,
        audio_url: 'https://download.quranicaudio.com/extra.mp3',
        file_size: 2000,
      },
    ],
  };
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(Response.json(payload));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'audio-list-test',
    'test-secret',
    'content'
  );
  expect(parseChapterAudioFiles(await client.chapterAudioFiles(7))).toEqual([
    {
      surah: 1,
      audioUrl: 'https://download.quranicaudio.com/one.mp3',
      fileSizeBytes: 4000,
      durationMs: 3000,
    },
    { surah: 3, audioUrl: 'https://download.quranicaudio.com/three.mp3' },
  ]);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(String(fetch.mock.calls[1][0])).toBe(
    'https://apis.quran.foundation/content/api/v4/chapter_recitations/7'
  );
});

it('replaces a rejected content token and retries the chapter request once', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(
      Response.json({ access_token: 'old-test-token', expires_in: 120 })
    )
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(
      Response.json({ access_token: 'replacement-test-token', expires_in: 120 })
    )
    .mockResolvedValueOnce(Response.json({ audio_file: { chapter_id: 1 } }));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'retry-test-id',
    'test-secret',
    'content'
  );
  await expect(client.chapterAudio(1, 1)).resolves.toEqual({
    audio_file: { chapter_id: 1 },
  });
  expect(fetch).toHaveBeenCalledTimes(4);
  const [, request] = fetch.mock.calls[3];
  expect(new Headers(request?.headers).get('x-auth-token')).toBe(
    'replacement-test-token'
  );
});

it('shares a content token across concurrent chapter requests and renews it before expiry', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(10_000);
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(
      Response.json({ access_token: 'shared-test-token', expires_in: 120 })
    )
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(
      Response.json({ access_token: 'renewed-test-token', expires_in: 120 })
    )
    .mockResolvedValueOnce(Response.json({}));
  vi.stubGlobal('fetch', fetch);
  const getClient = () =>
    createQuranFoundationClient('chapter-test-id', 'test-secret', 'content');
  const [first, second] = await Promise.all([getClient(), getClient()]);
  await Promise.all([first.chapterAudio(1, 1), second.chapterAudio(1, 2)]);
  expect(
    fetch.mock.calls.filter(([, options]) => options?.method === 'POST')
  ).toHaveLength(1);
  expect(
    fetch.mock.calls
      .slice(1)
      .map(([, options]) => new Headers(options?.headers).get('x-auth-token'))
  ).toEqual(['shared-test-token', 'shared-test-token']);

  now.mockReturnValue(101_000);
  const fresh = await getClient();
  await fresh.chapterAudio(1, 3);
  expect(
    fetch.mock.calls.filter(([, options]) => options?.method === 'POST')
  ).toHaveLength(2);
  expect(fetch).toHaveBeenCalledTimes(5);
  const [, request] = fetch.mock.calls[4];
  expect(new Headers(request?.headers).get('x-auth-token')).toBe(
    'renewed-test-token'
  );
});

it('authenticates and reads pagination through the final checkpoint', async () => {
  const coreChange = { type: 'RESOURCE_UPSERT', resource_group: 'quran_core' };
  const recitationChange = {
    type: 'ROW_UPSERT',
    resource_group: 'quran_core',
  };
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(
      syncPage('intermediate', '/api/v4/resources/sync?cursor=next', [
        coreChange,
      ])
    )
    .mockResolvedValueOnce(syncPage('checkpoint', null, [recitationChange]));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'test-id',
    'test-secret',
    'content'
  );
  await expect(client.sync()).resolves.toEqual({
    bootstrap: true,
    syncToken: 'checkpoint',
    mutations: [coreChange, recitationChange],
  });

  const [oauthUrl, oauth] = fetch.mock.calls[0];
  expect(oauthUrl).toBe('https://oauth2.quran.foundation/oauth2/token');
  expect(oauth?.method).toBe('POST');
  expect(new URLSearchParams(String(oauth?.body)).get('scope')).toBe('content');
  const [firstSyncUrl, firstSync] = fetch.mock.calls[1];
  const query = new URL(String(firstSyncUrl)).searchParams;
  expect(query.get('resources')).toBe('quran_core:1');
  expect(query.get('bootstrap')).toBe('true');
  expect(new Headers(firstSync?.headers).get('x-auth-token')).toBe(
    'test-access-token'
  );
  expect(String(fetch.mock.calls[2][0])).toBe(
    'https://apis.quran.foundation/content/api/v4/resources/sync?cursor=next'
  );
});

it('restarts a sync with an expired checkpoint and surfaces unavailable text', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(new Response(null, { status: 410 }))
    .mockResolvedValueOnce(syncPage('replacement'))
    .mockResolvedValueOnce(new Response(null, { status: 404 }));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'test-id',
    'test-secret',
    'content'
  );
  await expect(client.sync('expired')).resolves.toMatchObject({
    bootstrap: true,
    syncToken: 'replacement',
  });
  expect(
    new URL(String(fetch.mock.calls[1][0])).searchParams.get('sync_token')
  ).toBe('expired');
  await expect(client.snapshot('quran_core', 1)).rejects.toThrow('HTTP 404');
});

it.each([
  ['on another host', 'https://example.test/content/api/v4/resources/sync'],
  ['for a different endpoint', '/content/api/v4/chapters'],
  [
    'that repeats a visited page',
    '/content/api/v4/resources/sync?resources=quran_core%3A1&bootstrap=true',
  ],
])('rejects a pagination URL %s before requesting it', async (_, link) => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(syncPage(null, link));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'test-id',
    'test-secret',
    'content'
  );
  await expect(client.sync()).rejects.toThrow('invalid sync page URL');
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('requires a checkpoint on the final sync page', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(syncPage(null));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'test-id',
    'test-secret',
    'content'
  );
  await expect(client.sync()).rejects.toThrow('incomplete sync response');
});
