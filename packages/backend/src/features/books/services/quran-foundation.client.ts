import { z } from 'zod';
import { setTimeout as delay } from 'node:timers/promises';

const API_ORIGIN = 'https://apis.quran.foundation';
const AUDIO_ORIGIN = 'https://verses.quran.foundation';
const TOKEN_URL = 'https://oauth2.quran.foundation/oauth2/token';
const CONTENT_PATH = '/content/api/v4';
const RESOURCE_PATH = CONTENT_PATH + '/resources/';

export const QURAN_RESOURCE_FILTER = 'quran_core:1;recitations:7';
export const QURAN_RECITATION_ID = 7;

const syncPageSchema = z.object({
  sync: z.object({
    has_more: z.boolean(),
    next_page_url: z.string().nullable(),
    next_sync_token: z.string().min(1).nullable(),
    mutations: z.array(
      z.object({
        type: z.string(),
        resource_group: z.enum(['quran_core', 'recitations']),
      })
    ),
  }),
});

const snapshotSchema = z.object({
  resource_group: z.string(),
  resource_id: z.number(),
  records: z.array(z.object({ record_type: z.string() }).passthrough()),
});

class QuranFoundationError extends Error {
  constructor(
    readonly status: number,
    operation: string
  ) {
    super(`Quran Foundation ${operation} returned HTTP ${status}.`);
  }
}

async function request(
  url: string | URL,
  operation: string,
  options?: RequestInit
) {
  const headers = new Headers(options?.headers);
  headers.set('Accept', 'application/json');
  headers.set('Accept-Encoding', 'gzip');
  headers.set('User-Agent', 'Muminbook/1.0');
  async function attempt(): Promise<unknown> {
    const response = await fetch(url, {
      ...options,
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new QuranFoundationError(response.status, operation);
    }
    return response.json();
  }
  try {
    return await attempt();
  } catch (error) {
    if (
      options?.method !== 'POST' &&
      (!(error instanceof QuranFoundationError) || error.status >= 500)
    ) {
      await delay(1_000);
      try {
        return await attempt();
      } catch (retryError) {
        error = retryError;
      }
    }
    if (error instanceof QuranFoundationError) throw error;
    throw new Error(
      `Could not read the Quran Foundation ${operation} response.`
    );
  }
}

export function resolveQuranAudioUrl(raw: string) {
  const url = new URL(raw, AUDIO_ORIGIN);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Quran Foundation returned an invalid audio URL.');
  }
  return url.href;
}

export async function createQuranFoundationClient(
  clientId: string,
  clientSecret: string,
  scope: string
) {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const token = z.object({ access_token: z.string().min(1) }).parse(
    await request(TOKEN_URL, 'token request', {
      method: 'POST',
      headers: { Authorization: `Basic ${basic}` },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope }),
    })
  );
  const headers = {
    'x-client-id': clientId,
    'x-auth-token': token.access_token,
  };

  async function readChanges(token?: string) {
    let url = new URL(RESOURCE_PATH + 'sync', API_ORIGIN);
    url.searchParams.set('resources', QURAN_RESOURCE_FILTER);
    if (token) url.searchParams.set('sync_token', token);
    else url.searchParams.set('bootstrap', 'true');

    const seen = new Set<string>();
    const mutations: z.infer<typeof syncPageSchema>['sync']['mutations'] = [];
    for (;;) {
      if (
        url.origin !== API_ORIGIN ||
        url.pathname !== RESOURCE_PATH + 'sync' ||
        seen.has(url.href)
      ) {
        throw new Error('Quran Foundation returned an invalid sync page URL.');
      }
      seen.add(url.href);
      const { sync } = syncPageSchema.parse(
        await request(url, 'content sync', { headers })
      );
      mutations.push(...sync.mutations);
      if (!sync.has_more && sync.next_sync_token) {
        return { mutations, syncToken: sync.next_sync_token };
      }
      if (!sync.has_more || !sync.next_page_url) {
        throw new Error(
          'Quran Foundation returned an incomplete sync response.'
        );
      }
      // The API returns pagination links relative to the content service.
      const next = sync.next_page_url;
      url = new URL(
        next.startsWith('/api/v4/') ? '/content' + next : next,
        API_ORIGIN
      );
    }
  }

  return {
    async sync(previousToken?: string) {
      try {
        return {
          ...(await readChanges(previousToken)),
          bootstrap: !previousToken,
        };
      } catch (error) {
        if (
          !(error instanceof QuranFoundationError) ||
          error.status !== 410 ||
          !previousToken
        )
          throw error;
        return { ...(await readChanges()), bootstrap: true };
      }
    },
    async snapshot(group: 'quran_core' | 'recitations', id: number) {
      const url = new URL(
        `${RESOURCE_PATH}snapshots/${group}/${id}`,
        API_ORIGIN
      );
      try {
        const snapshot = snapshotSchema.parse(
          await request(url, `${group} snapshot`, { headers })
        );
        if (snapshot.resource_group !== group || snapshot.resource_id !== id) {
          throw new Error(
            'Quran Foundation returned a different snapshot resource.'
          );
        }
        return snapshot.records;
      } catch (error) {
        if (
          group === 'recitations' &&
          error instanceof QuranFoundationError &&
          error.status === 404
        ) {
          return [];
        }
        throw error;
      }
    },
  };
}
