import {
  InfiniteQueryObserver,
  onlineManager,
  QueryClient,
} from '@tanstack/react-query';
import { QuranDivisionType } from '@muminbook/core';
import { expect, it, vi } from 'vitest';
import type { AyahContent, ReadingPage } from '../../types';
import {
  getReadingPanelParams,
  readingPagesOptions,
} from '../readingPagesOptions';
import { getReading } from '../reading.service';

vi.mock('../reading.service', () => ({ getReading: vi.fn() }));

const entry = (uuid: number, text = `Verse ${uuid}`): AyahContent => ({
  _id: String(uuid),
  uuid,
  ayahNumber: uuid,
  surahId: 'first',
  surahStart: uuid === 1,
  content: { text },
});

const firstPage: ReadingPage = {
  data: [entry(1), entry(2)],
  prevCursor: 1,
  nextCursor: 2,
  hasNext: true,
  hasPrevious: false,
};

const lastPage: ReadingPage = {
  data: [entry(3), entry(4)],
  prevCursor: 3,
  nextCursor: 4,
  hasNext: false,
  hasPrevious: true,
};

it('can open and page through a local edition without connectivity', async () => {
  const read = vi
    .fn<typeof getReading>()
    .mockResolvedValueOnce(firstPage)
    .mockResolvedValueOnce(lastPage);
  const client = new QueryClient();
  const online = onlineManager.isOnline();
  onlineManager.setOnline(false);
  try {
    const observer = new InfiniteQueryObserver(
      client,
      readingPagesOptions({
        ...getReadingPanelParams('indopak')!,
        pageReader: { key: 'local-edition', read },
      })
    );
    expect((await observer.refetch()).data?.pages).toEqual([firstPage]);
    expect((await observer.fetchNextPage()).data?.pages).toEqual([
      firstPage,
      lastPage,
    ]);
    expect(read).toHaveBeenCalledTimes(2);
  } finally {
    client.clear();
    onlineManager.setOnline(online);
  }
});

it('loads a tafsir range once and pages from the end of its coverage', async () => {
  const section = entry(1, 'Commentary');
  section.content.tafsir = {
    passageId: 1691,
    endUuid: 3,
    from: '1:1',
    to: '1:3',
  };
  const gap = entry(4, '');
  gap.content.tafsir = { endUuid: 6236, from: '1:4', to: '114:6' };
  vi.mocked(getReading)
    .mockReset()
    .mockResolvedValueOnce({
      data: [section],
      anchorUuid: 1,
      prevCursor: 1,
      nextCursor: 3,
      hasNext: true,
      hasPrevious: false,
    })
    .mockResolvedValueOnce({
      data: [gap],
      prevCursor: 4,
      nextCursor: 6236,
      hasNext: false,
      hasPrevious: true,
    });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const observer = new InfiniteQueryObserver(
    client,
    readingPagesOptions({
      ...getReadingPanelParams('ibn-kathir')!,
      resumeUuid: 2,
    })
  );

  expect((await observer.refetch()).data?.pages[0].anchorUuid).toBe(1);
  expect((await observer.fetchNextPage()).data?.pages[1].data).toEqual([gap]);
  expect(vi.mocked(getReading).mock.calls[1][1].afterUuid).toBe(3);
  client.clear();
});

it.each([
  ['starting after a gap', { ...lastPage, data: [entry(4), entry(5)] }],
  ['with a missing middle ayah', { ...lastPage, data: [entry(3), entry(5)] }],
  ['with a duplicate ayah', { ...lastPage, data: [entry(3), entry(3)] }],
  ['with a blank ayah', { ...lastPage, data: [entry(3, ' '), entry(4)] }],
  [
    'with a cursor beyond its last ayah',
    { ...lastPage, hasNext: true, nextCursor: 5 },
  ],
] as const)(
  'keeps the verified prefix and retries a page %s',
  async (_label, invalid) => {
    vi.mocked(getReading)
      .mockReset()
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(invalid)
      .mockResolvedValueOnce(lastPage);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const observer = new InfiniteQueryObserver(
      client,
      readingPagesOptions({
        source: 'indopak',
        divisionType: 'surah',
        divisionNumber: 1,
        category: 'quran',
      })
    );

    await observer.refetch();
    const failed = await observer.fetchNextPage();
    expect(failed.isFetchNextPageError).toBe(true);
    expect(failed.data?.pages).toEqual([firstPage]);

    const retried = await observer.fetchNextPage();
    expect(retried.data?.pages.flatMap(({ data }) => data)).toEqual([
      ...firstPage.data,
      ...lastPage.data,
    ]);
    expect(
      vi
        .mocked(getReading)
        .mock.calls.slice(1)
        .map(([, params]) => params.afterUuid)
    ).toEqual([2, 2]);
    client.clear();
  }
);

it('keeps the visible page and retries the same earlier cursor when text is missing', async () => {
  vi.mocked(getReading)
    .mockReset()
    .mockResolvedValueOnce({ ...lastPage, anchorUuid: 3 })
    .mockResolvedValueOnce({ ...firstPage, data: [entry(1)] })
    .mockResolvedValueOnce(firstPage);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const observer = new InfiniteQueryObserver(
    client,
    readingPagesOptions({
      source: 'indopak',
      divisionType: QuranDivisionType.Surah,
      divisionNumber: 1,
      category: 'quran',
      context: 'true',
      resumeUuid: 3,
    })
  );

  await observer.refetch();
  const failed = await observer.fetchPreviousPage();
  expect(failed.isFetchPreviousPageError).toBe(true);
  expect(failed.data?.pages).toEqual([{ ...lastPage, anchorUuid: 3 }]);

  const retried = await observer.fetchPreviousPage();
  expect(retried.hasPreviousPage).toBe(false);
  expect(retried.hasNextPage).toBe(false);
  expect(
    retried.data?.pages.map(({ data }) => data.map(({ uuid }) => uuid))
  ).toEqual([
    [1, 2],
    [3, 4],
  ]);
  expect(
    vi
      .mocked(getReading)
      .mock.calls.map(([, { atUuid, beforeUuid }]) => [atUuid, beforeUuid])
  ).toEqual([
    [3, undefined],
    [undefined, 3],
    [undefined, 3],
  ]);
  client.clear();
});

it('falls back to the first real Ruku when an older workspace stored an unavailable Ruku', () => {
  expect(
    getReadingPanelParams('indopak', {
      divisionType: QuranDivisionType.Ruku,
      divisionNumber: 559,
    })
  ).toMatchObject({ divisionType: QuranDivisionType.Ruku, divisionNumber: 1 });
});

it('opens Ruku 558 when it exists in the current Quran dataset', () => {
  expect(
    getReadingPanelParams(
      'indopak',
      { divisionType: QuranDivisionType.Ruku, divisionNumber: 558 },
      { ruku: [{ ruku: 558, totalAyat: 6 }] }
    )
  ).toMatchObject({
    divisionType: QuranDivisionType.Ruku,
    divisionNumber: 558,
  });
});
