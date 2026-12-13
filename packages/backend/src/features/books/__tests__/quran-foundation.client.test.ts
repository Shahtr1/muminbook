import { afterEach, expect, it, vi } from 'vitest';
import { createQuranFoundationClient } from '../services/quran-foundation.client.js';

const tokenResponse = () =>
  Response.json({ access_token: 'test-access-token' });
const syncPage = (nextToken: string | null, nextPage: string | null = null) =>
  Response.json({
    sync: {
      has_more: Boolean(nextPage),
      next_page_url: nextPage,
      next_sync_token: nextToken,
      mutations: [],
    },
  });

afterEach(() => vi.unstubAllGlobals());

it('authenticates and reads pagination through the final checkpoint', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(syncPage(null, '/api/v4/resources/sync?cursor=next'))
    .mockResolvedValueOnce(syncPage('checkpoint'));
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'test-id',
    'test-secret',
    'content'
  );
  await expect(client.sync()).resolves.toEqual({
    bootstrap: true,
    syncToken: 'checkpoint',
    mutations: [],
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

it('rejects a pagination URL on another host without forwarding credentials', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(tokenResponse())
    .mockResolvedValueOnce(
      syncPage(null, 'https://example.test/content/api/v4/resources/sync')
    );
  vi.stubGlobal('fetch', fetch);
  const client = await createQuranFoundationClient(
    'test-id',
    'test-secret',
    'content'
  );
  await expect(client.sync()).rejects.toThrow('invalid sync page URL');
  expect(fetch).toHaveBeenCalledTimes(2);
});
