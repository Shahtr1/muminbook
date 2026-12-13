import { afterEach, expect, it, vi } from 'vitest';
import { createQuranFoundationClient } from '../services/quran-foundation.client.js';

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

afterEach(() => vi.unstubAllGlobals());

it('authenticates and reads pagination through the final checkpoint', async () => {
  const coreChange = { type: 'RESOURCE_UPSERT', resource_group: 'quran_core' };
  const recitationChange = {
    type: 'ROW_UPSERT',
    resource_group: 'recitations',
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
  expect(query.get('resources')).toBe('quran_core:1;recitations:7');
  expect(query.get('bootstrap')).toBe('true');
  expect(new Headers(firstSync?.headers).get('x-auth-token')).toBe(
    'test-access-token'
  );
  expect(String(fetch.mock.calls[2][0])).toBe(
    'https://apis.quran.foundation/content/api/v4/resources/sync?cursor=next'
  );
});

it('restarts a sync with an expired checkpoint and accepts unavailable recitation audio', async () => {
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
  await expect(client.snapshot('recitations', 7)).resolves.toEqual([]);
});

it.each([
  ['on another host', 'https://example.test/content/api/v4/resources/sync'],
  ['for a different endpoint', '/content/api/v4/chapters'],
  [
    'that repeats a visited page',
    '/content/api/v4/resources/sync?resources=quran_core%3A1%3Brecitations%3A7&bootstrap=true',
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
