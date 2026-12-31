import { QURAN_AYAH_COUNT } from '@muminbook/core';
import type {
  AyahContent,
  ReadingPage,
  Surah,
} from '@muminbook/web/reading/types';
import API from '@muminbook/web/transport';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  finishOfflineEditionTransfer,
  getOfflineTransfers,
  listOfflineEditions,
  readOfflineEdition,
  readOfflinePassages,
  saveOfflineEdition,
  subscribeToOfflineTransfers,
  type OfflineEdition,
} from '../androidOfflineBooks';

const { store, finish, progress, requestPermission } = vi.hoisted(() => ({
  store: new Map<string, unknown>(),
  finish: vi.fn(),
  progress: vi.fn(),
  requestPermission: vi.fn(),
}));

vi.mock('@muminbook/web/transport', () => ({ default: { get: vi.fn() } }));
vi.mock('../../../platform/android/androidReadingDatabase', () => ({
  readAndroidReadingData: async (key: string) => store.get(key),
  writeAndroidReadingData: async (key: string, value: unknown) => {
    store.set(key, value);
  },
  removeAndroidReadingData: async (prefix: string) => {
    for (const key of store.keys())
      if (key.startsWith(prefix)) store.delete(key);
  },
}));
vi.mock('../../../platform/android/androidDownloadNotifications', () => ({
  androidDownloadNotification: () => ({ finish, progress, requestPermission }),
}));

const surahs: Surah[] = Array.from({ length: 114 }, (_, index) => ({
  _id: `surah-${index + 1}`,
  uuid: index + 1,
  name: '',
  meaning: '',
  transliteration: '',
  revelationPlace: '',
  totalAyat: index === 113 ? QURAN_AYAH_COUNT - 113 * 50 : 50,
}));
const passages: AyahContent[] = surahs.flatMap((surah, index) =>
  Array.from({ length: surah.totalAyat }, (_, ayah) => ({
    _id: `${index + 1}:${ayah + 1}`,
    uuid: index * 50 + ayah + 1,
    surahId: surah._id,
    surahStart: ayah === 0,
    ayahNumber: ayah + 1,
    content: { text: `Fixture passage ${ayah + 1}` },
  }))
);
const page = (afterUuid: number): ReadingPage => {
  const end = Math.min(afterUuid + 1000, QURAN_AYAH_COUNT);
  return {
    data: passages.slice(afterUuid, end),
    nextCursor: end,
    prevCursor: afterUuid + 1,
    hasNext: end < QURAN_AYAH_COUNT,
    hasPrevious: afterUuid > 0,
  };
};
const previous: OfflineEdition = {
  source: 'indopak',
  revision: 'published',
  copy: 'published',
  previousCopy: 'obsolete',
  starts: [1],
  surahs,
  checkedAt: 0,
};
const get = vi.mocked(API.get);

function seedPublished() {
  store.set('edition:indopak', previous);
  store.set('book:indopak:published:1', passages.slice(0, 4));
  store.set('book:indopak:obsolete:1', passages.slice(0, 4));
}

function serveEdition(
  revision: string | null = 'new/revision',
  readPage = page
) {
  get.mockImplementation(async (url, config) => {
    if (url.endsWith('/revision')) return { revision };
    if (url.endsWith('/surahs')) return surahs;
    return readPage(config?.params.afterUuid);
  });
}

beforeEach(() => {
  store.clear();
  vi.clearAllMocks();
  get.mockReset();
});

it('deduplicates transfers, publishes only the complete edition, and keeps one rollback copy', async () => {
  seedPublished();
  const changes = vi.fn();
  const unsubscribe = subscribeToOfflineTransfers(changes);
  try {
    const lastPage = Promise.withResolvers<ReadingPage>();
    get.mockImplementation(async (url, config) => {
      if (url.endsWith('/revision')) return { revision: 'new/revision' };
      if (url.endsWith('/surahs')) return surahs;
      const after = config?.params.afterUuid;
      return after === 6000 ? lastPage.promise : page(after);
    });
    const transfer = saveOfflineEdition('indopak', true);
    expect(getOfflineTransfers().indopak).toEqual({ queued: true });
    expect(saveOfflineEdition('indopak')).toBe(transfer);
    await vi.waitFor(() =>
      expect(get).toHaveBeenCalledWith('/books/offline/indopak/page', {
        params: { revision: 'new/revision', afterUuid: 6000 },
      })
    );
    expect(await readOfflineEdition('indopak')).toEqual(previous);
    lastPage.resolve(page(6000));
    const edition = (await transfer)!;
    expect(edition.previousCopy).toBe('published');
    expect(edition.starts).toEqual([1, 1001, 2001, 3001, 4001, 5001, 6001]);
    expect(await listOfflineEditions()).toEqual([edition]);
    expect(store.has('book:indopak:published:1')).toBe(true);
    expect(store.has('book:indopak:obsolete:1')).toBe(false);
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(progress).toHaveBeenLastCalledWith(0.99);
    expect(finish).toHaveBeenCalledExactlyOnceWith(true);
    expect(changes).toHaveBeenCalled();
    expect(getOfflineTransfers().indopak).toBeUndefined();
  } finally {
    unsubscribe();
  }
});

it.each([
  [
    'missing passage',
    (page: ReadingPage) => ({ ...page, data: page.data.slice(1) }),
  ],
  [
    'wrong surah',
    (page: ReadingPage) => ({
      ...page,
      data: [{ ...page.data[0], surahId: 'wrong' }, ...page.data.slice(1)],
    }),
  ],
  [
    'wrong ayah',
    (page: ReadingPage) => ({
      ...page,
      data: [{ ...page.data[0], ayahNumber: 99 }, ...page.data.slice(1)],
    }),
  ],
  [
    'blank text',
    (page: ReadingPage) => ({
      ...page,
      data: [
        { ...page.data[0], content: { text: ' ' } },
        ...page.data.slice(1),
      ],
    }),
  ],
  ['incorrect cursor', (page: ReadingPage) => ({ ...page, nextCursor: 42 })],
  ['premature end', (page: ReadingPage) => ({ ...page, hasNext: false })],
] as const)(
  'keeps the old edition when new pages contain %s',
  async (_label, corrupt) => {
    seedPublished();
    serveEdition(undefined, (after) =>
      after === 1000 ? corrupt(page(after)) : page(after)
    );
    const transfer = saveOfflineEdition('indopak');
    await expect(transfer).rejects.toThrow('The book edition is incomplete');
    await expect(
      finishOfflineEditionTransfer('indopak')
    ).resolves.toBeUndefined();
    expect(getOfflineTransfers().indopak).toEqual({ failed: true });
    expect(await readOfflineEdition('indopak')).toEqual(previous);
    expect(store.has('book:indopak:new%2Frevision:1')).toBe(false);
    expect(finish).toHaveBeenCalledExactlyOnceWith(false);
  }
);

it('does not download unchanged pages and removes local data when the edition is withdrawn', async () => {
  seedPublished();
  serveEdition('published');
  expect(await saveOfflineEdition('indopak')).toMatchObject({
    revision: 'published',
    checkedAt: expect.any(Number),
  });
  expect(get).toHaveBeenCalledExactlyOnceWith(
    '/books/offline/indopak/revision'
  );
  expect(progress).not.toHaveBeenCalled();
  expect(store.has('book:indopak:published:1')).toBe(true);

  serveEdition(null);
  await expect(saveOfflineEdition('indopak')).resolves.toBeUndefined();
  expect(await readOfflineEdition('indopak')).toBeUndefined();
  expect(store.size).toBe(0);
});

it('restores a saved page and reads in either direction across page boundaries', async () => {
  const edition = { ...previous, starts: [1, 5, 9] };
  for (const start of edition.starts) {
    store.set(
      `book:indopak:published:${start}`,
      passages.slice(start - 1, start + 3)
    );
  }
  const read = async (params: Parameters<typeof readOfflinePassages>[1]) => {
    const result = await readOfflinePassages(edition, params);
    return { ...result, data: result.data.map(({ uuid }) => uuid) };
  };
  await expect(read({ atUuid: 3, limit: 3 })).resolves.toMatchObject({
    data: [3, 4, 5],
    anchorUuid: 3,
    prevCursor: 3,
    nextCursor: 5,
  });
  await expect(read({ beforeUuid: 7, limit: 4 })).resolves.toMatchObject({
    data: [3, 4, 5, 6],
  });
  await expect(read({ afterUuid: 8, limit: 2 })).resolves.toMatchObject({
    data: [9, 10],
  });
  await expect(read({ limit: 1 })).resolves.toMatchObject({
    data: [1],
    hasPrevious: false,
  });
  await expect(read({ beforeUuid: 1 })).rejects.toThrow(
    'Offline book data is missing'
  );
  store.delete('book:indopak:published:5');
  await expect(read({ atUuid: 6 })).rejects.toThrow(
    'Offline book data is missing'
  );
});
