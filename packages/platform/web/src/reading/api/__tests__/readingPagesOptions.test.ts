import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import type { AyahContent, ReadingPage } from '../../types';
import { readingPagesOptions } from '../readingPagesOptions';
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
        source: 'uthmani',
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
