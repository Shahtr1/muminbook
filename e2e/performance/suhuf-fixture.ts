import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { positionKey } from '../../packages/suhuf/src/workspace/workspacePositionKey';
import type { SuhufConfig } from '../../packages/suhuf/src/types';
import { mockNunitoSans } from '../visual/fixtures/mock-nunito-sans';
import { recitationMedia } from '../visual/fixtures/recitation-media';

export const readerWorkspaces = [
  { id: 'perf-a', title: 'Suhuf benchmark A', uuid: 30, ayah: 23 },
  { id: 'perf-b', title: 'Suhuf benchmark B', uuid: 150, ayah: 143 },
] as const;

const source = 'indopak';
const audioUrl = 'https://audio.example.test/benchmark.wav';
export const nextAudioUrl = 'https://audio.example.test/benchmark-next.wav';
export const benchmarkAudioUrl = audioUrl;
const { excerpts } = JSON.parse(
  readFileSync(
    new URL('../visual/fixtures/quran-reader.json', import.meta.url),
    'utf8'
  )
) as {
  excerpts: {
    uuid: number;
    sno: number;
    surahId: number;
    juzId: number;
    manzil: number;
    ruku: number;
    hizbQuarter: number;
    surahStart: boolean;
    ayah: string;
  }[];
};

export async function mockSuhuf(
  page: Page,
  appOrigin: string,
  { recordingDelay = 0 } = {}
) {
  const workspaces = readerWorkspaces.map<{
    _id: string;
    title: string;
    config: SuhufConfig;
  }>(({ id, title, uuid }) => ({
    _id: id,
    title,
    config: {
      panels: [
        {
          active: true,
          direction: 'left',
          fileType: 'reading',
          source,
          activeTabId: 'book:' + source,
          tabs: [{ id: 'book:' + source, fileType: 'reading', source }],
        },
      ],
      positions: {
        [positionKey(['reading', source, 'surah', 1])]: {
          id: `ayah-${uuid}`,
          uuid,
          offset: 0,
        },
      },
    },
  }));
  const fixtures: Record<string, unknown> = {
    '/auth/csrf': { csrfToken: 'benchmark-csrf' },
    '/user': {
      _id: 'reader',
      name: 'Reader',
      email: 'reader@example.test',
      roles: ['user'],
    },
    '/windows': workspaces.map(({ _id, title }) => ({
      _id: `window-${_id}`,
      type: 'Suhuf',
      typeId: { _id, title },
    })),
    '/windows/sada': { open: false },
    '/books': [{ uuid: source, label: 'The Quran' }],
    '/books/surahs': [
      { _id: '1', uuid: 1, name: 'Al-Fatihah', totalAyat: 7 },
      { _id: '2', uuid: 2, name: 'Al-Baqarah', totalAyat: 286 },
      ...(recordingDelay
        ? [{ _id: '3', uuid: 3, name: 'Ali Imran', totalAyat: 200 }]
        : []),
    ],
    '/books/juz': [],
    '/books/quran-structure': {},
    '/suhuf/quran-reading-preferences': {},
    '/suhuf/annotations': { items: [], nextCursor: null },
    '/books/quran-recitations/7/2': {
      audioUrl,
      timings: Array.from({ length: 286 }, (_, index) => ({
        ayah: index + 1,
        startMs: index * 1000,
        endMs: (index + 1) * 1000,
      })),
    },
    '/books/quran-recitations/7/3': {
      audioUrl: nextAudioUrl,
      timings: [{ ayah: 1, startMs: 0, endMs: 10_000 }],
    },
  };

  // Keep the benchmark independent of the network and any running backend.
  await page.route(
    (url) => url.origin !== appOrigin,
    (route) => route.abort()
  );
  await mockNunitoSans(page);
  await page.route(audioUrl, recitationMedia(286));
  await page.route(nextAudioUrl, recitationMedia(286));
  let bookRequests = 0;
  await page.route('http://127.0.0.1:4179/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    const workspace = workspaces.find(
      ({ _id }) => pathname === `/suhuf/${_id}`
    );
    if (workspace) return route.fulfill({ json: workspace });
    const saved = workspaces.find(
      ({ _id }) => pathname === `/suhuf/${_id}/config`
    );
    if (saved && route.request().method() === 'PATCH') {
      const { positions, ...patch } = route
        .request()
        .postDataJSON() as SuhufConfig;
      saved.config = {
        ...saved.config,
        ...patch,
        positions: { ...saved.config.positions, ...positions },
      };
      return route.fulfill({ json: saved });
    }
    if (pathname === `/books/${source}`) {
      bookRequests++;
      const anchorUuid = Number(searchParams.get('atUuid'));
      if (!readerWorkspaces.some(({ uuid }) => uuid === anchorUuid)) {
        return route.fulfill({
          status: 400,
          json: { message: 'Unexpected book cursor' },
        });
      }
      const data = excerpts
        .filter(({ uuid }) => uuid >= anchorUuid && uuid < anchorUuid + 40)
        .map((ayah) => ({
          _id: String(ayah.uuid),
          uuid: ayah.uuid,
          ayahNumber: ayah.sno,
          surahId: String(ayah.surahId),
          surahStart: ayah.surahStart,
          content: { text: ayah.ayah },
          passage: {
            uuid: ayah.uuid,
            ayahNumber: ayah.sno,
            divisions: {
              surah: ayah.surahId,
              juz: ayah.juzId,
              manzil: ayah.manzil,
              hizb: Math.ceil(ayah.hizbQuarter / 4),
              ruku: ayah.ruku,
            },
            starts: [],
          },
        }));
      return route.fulfill({
        json: { data, anchorUuid, hasNext: false, hasPrevious: false },
      });
    }
    if (recordingDelay && pathname.startsWith('/books/quran-recitations/7/'))
      await new Promise((resolve) => setTimeout(resolve, recordingDelay));
    return Object.hasOwn(fixtures, pathname)
      ? route.fulfill({ json: fixtures[pathname] })
      : route.fulfill({
          status: 404,
          json: { message: 'Unmocked benchmark request' },
        });
  });
  return () => bookRequests;
}
