import { z } from 'zod';
import { IBN_KATHIR_RESOURCE_ID } from '@muminbook/core';
import { setTimeout as delay } from 'node:timers/promises';

const API_ORIGIN = 'https://apis.quran.foundation';
const AUDIO_ORIGIN = 'https://verses.quran.foundation';
const TOKEN_URL = 'https://oauth2.quran.foundation/oauth2/token';
const CONTENT_PATH = '/content/api/v4';
const RESOURCE_PATH = CONTENT_PATH + '/resources/';
const SYNC_PATH = RESOURCE_PATH + 'sync';

export const QURAN_RESOURCE_FILTER = 'quran_core:1';
export const SAHIH_RESOURCE_ID = 20;
export const SAHIH_RESOURCE_FILTER = 'translations:20';

export const IBN_KATHIR_RESOURCE_FILTER =
  `tafsirs:${IBN_KATHIR_RESOURCE_ID}` as const;

const resourceGroupSchema = z.enum(['quran_core', 'translations', 'tafsirs']);
type ResourceFilter =
  | typeof QURAN_RESOURCE_FILTER
  | typeof SAHIH_RESOURCE_FILTER
  | typeof IBN_KATHIR_RESOURCE_FILTER;

const syncPageSchema = z.object({
  sync: z.object({
    has_more: z.boolean(),
    next_page_url: z.string().nullable(),
    next_sync_token: z.string().min(1).nullable(),
    mutations: z.array(
      z.object({
        type: z.string(),
        resource_group: resourceGroupSchema,
      })
    ),
  }),
});

type ResourceGroup = z.infer<typeof resourceGroupSchema>;
type SyncMutations = z.infer<typeof syncPageSchema>['sync']['mutations'];

const snapshotSchema = z.object({
  resource_group: z.string(),
  resource_id: z.number(),
  records: z.array(
    z.object({ record_type: z.string().optional() }).passthrough()
  ),
});

export class QuranFoundationError extends Error {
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
  options?: RequestInit,
  timeoutMs = 90_000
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
      signal: AbortSignal.timeout(timeoutMs),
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

async function requestAccessToken(
  clientId: string,
  clientSecret: string,
  scope: string
) {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const { access_token, expires_in } = z
    .object({
      access_token: z.string().min(1),
      expires_in: z.number().positive().optional(),
    })
    .parse(
      await request(TOKEN_URL, 'token request', {
        method: 'POST',
        headers: { Authorization: `Basic ${basic}` },
        body: new URLSearchParams({ grant_type: 'client_credentials', scope }),
      })
    );
  return {
    accessToken: access_token,
    expiresAt: Date.now() + (expires_in ?? 0) * 1000,
  };
}

type AccessTokenRequest = {
  clientId: string;
  clientSecret: string;
  scope: string;
  accessToken?: string;
  expiresAt?: number;
  result: ReturnType<typeof requestAccessToken>;
};

let accessTokenRequest: AccessTokenRequest | undefined;

async function getAccessToken(
  clientId: string,
  clientSecret: string,
  scope: string
) {
  if (
    accessTokenRequest?.clientId === clientId &&
    accessTokenRequest.clientSecret === clientSecret &&
    accessTokenRequest.scope === scope &&
    (accessTokenRequest.expiresAt === undefined ||
      accessTokenRequest.expiresAt > Date.now() + 30_000)
  ) {
    return (await accessTokenRequest.result).accessToken;
  }
  const entry: AccessTokenRequest = {
    clientId,
    clientSecret,
    scope,
    result: requestAccessToken(clientId, clientSecret, scope),
  };
  accessTokenRequest = entry;
  try {
    const { accessToken, expiresAt } = await entry.result;
    entry.accessToken = accessToken;
    entry.expiresAt = expiresAt;
    return accessToken;
  } catch (error) {
    if (accessTokenRequest === entry) accessTokenRequest = undefined;
    throw error;
  }
}

function createFirstSyncPageUrl(resource: ResourceFilter, syncToken?: string) {
  const url = new URL(SYNC_PATH, API_ORIGIN);
  url.searchParams.set('resources', resource);

  // Resume from the saved checkpoint or request a baseline on the first sync.
  if (syncToken) {
    url.searchParams.set('sync_token', syncToken);
  } else {
    url.searchParams.set('bootstrap', 'true');
  }
  return url;
}

function resolveNextSyncPageUrl(
  link: string,
  visitedPages: ReadonlySet<string>
) {
  // Some pagination links are relative to the content service and omit /content.
  const path = link.startsWith('/api/v4/') ? `/content${link}` : link;
  const url = new URL(path, API_ORIGIN);

  // Keep authenticated requests on the sync endpoint and stop pagination loops.
  if (
    url.origin !== API_ORIGIN ||
    url.pathname !== SYNC_PATH ||
    visitedPages.has(url.href)
  ) {
    throw new Error('Quran Foundation returned an invalid sync page URL.');
  }
  return url;
}

async function readChanges(
  headers: HeadersInit,
  resource: ResourceFilter,
  syncToken?: string
) {
  let pageUrl = createFirstSyncPageUrl(resource, syncToken);
  const visitedPages = new Set<string>();
  const mutations: SyncMutations = [];

  while (true) {
    visitedPages.add(pageUrl.href);
    const { sync: page } = syncPageSchema.parse(
      await request(pageUrl, 'content sync', { headers })
    );
    mutations.push(...page.mutations);

    // Use the new checkpoint only after collecting all pages.
    if (!page.has_more && page.next_sync_token) {
      return { mutations, syncToken: page.next_sync_token };
    }
    if (!page.has_more || !page.next_page_url) {
      throw new Error('Quran Foundation returned an incomplete sync response.');
    }
    pageUrl = resolveNextSyncPageUrl(page.next_page_url, visitedPages);
  }
}

async function syncResources(
  headers: HeadersInit,
  resource: ResourceFilter,
  previousToken?: string
) {
  try {
    const changes = await readChanges(headers, resource, previousToken);
    return { ...changes, bootstrap: !previousToken };
  } catch (error) {
    // A 410 means the saved checkpoint expired. Start over with a fresh baseline.
    if (
      previousToken &&
      error instanceof QuranFoundationError &&
      error.status === 410
    ) {
      const changes = await readChanges(headers, resource);
      return { ...changes, bootstrap: true };
    }
    throw error;
  }
}

async function readSnapshot(
  headers: HeadersInit,
  group: ResourceGroup,
  id: number
) {
  const url = new URL(`${RESOURCE_PATH}snapshots/${group}/${id}`, API_ORIGIN);
  const snapshot = snapshotSchema.parse(
    await request(url, `${group} snapshot`, { headers })
  );
  if (snapshot.resource_group !== group || snapshot.resource_id !== id)
    throw new Error('Quran Foundation returned a different snapshot resource.');
  return snapshot.records;
}

export async function createQuranFoundationClient(
  clientId: string,
  clientSecret: string,
  scope: string
) {
  let accessToken = await getAccessToken(clientId, clientSecret, scope);
  const headersFor = (token: string) => ({
    'x-client-id': clientId,
    'x-auth-token': token,
  });

  async function withAccessToken<T>(
    read: (headers: HeadersInit) => Promise<T>
  ) {
    const attempted = accessToken;
    try {
      return await read(headersFor(attempted));
    } catch (error) {
      if (!(error instanceof QuranFoundationError) || error.status !== 401)
        throw error;
      if (
        accessTokenRequest?.accessToken === attempted &&
        accessTokenRequest.clientId === clientId &&
        accessTokenRequest.clientSecret === clientSecret &&
        accessTokenRequest.scope === scope
      )
        accessTokenRequest = undefined;
      accessToken = await getAccessToken(clientId, clientSecret, scope);
      return read(headersFor(accessToken));
    }
  }

  return {
    chapterReciters: () =>
      withAccessToken((headers) =>
        request(
          new URL(RESOURCE_PATH + 'chapter_reciters', API_ORIGIN),
          'chapter reciters',
          { headers }
        )
      ),
    chapterAudio: (reciter: number, surah: number) => {
      const url = new URL(
        `${CONTENT_PATH}/chapter_recitations/${reciter}/${surah}`,
        API_ORIGIN
      );
      url.searchParams.set('segments', 'true');
      return withAccessToken((headers) =>
        request(url, 'chapter audio', { headers })
      );
    },
    chapterAudioFiles: (reciter: number) =>
      withAccessToken((headers) =>
        request(
          new URL(`${CONTENT_PATH}/chapter_recitations/${reciter}`, API_ORIGIN),
          'chapter audio files',
          { headers },
          5_000
        )
      ),
    sync: (
      previousToken?: string,
      resource: ResourceFilter = QURAN_RESOURCE_FILTER
    ) =>
      withAccessToken((headers) =>
        syncResources(headers, resource, previousToken)
      ),
    translationResources: () =>
      withAccessToken((headers) =>
        request(
          new URL(RESOURCE_PATH + 'translations?language=en', API_ORIGIN),
          'translation resources',
          { headers }
        )
      ),
    snapshot: (group: ResourceGroup, id: number) =>
      withAccessToken((headers) => readSnapshot(headers, group, id)),
  };
}
