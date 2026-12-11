import { QURAN_AYAH_COUNT, QuranDivisionType } from '@muminbook/core';
import { beforeEach, expect, it, vi } from 'vitest';
import { getBookPage } from '../services/get-book-page.service.js';
import QuranModel from '../models/quran.model.js';
import { readBundledText } from '../services/quran-source.js';

vi.mock('../models/quran.model', () => ({ default: { aggregate: vi.fn() } }));

const aggregate = vi.mocked(QuranModel.aggregate);
const edition = readBundledText('json/quran');
const ayah = (uuid: number) => ({
  uuid,
  content: { text: edition.get(uuid)?.ayah },
});

beforeEach(() => aggregate.mockReset());

it.each([
  {
    cursor: { afterUuid: 10 },
    rows: [11, 12],
    returned: [11, 12],
    match: { $gt: 10 },
    direction: 1,
  },
  {
    cursor: { beforeUuid: 10 },
    rows: [9, 8],
    returned: [8, 9],
    match: { $lt: 10 },
    direction: -1,
  },
])(
  'keeps contiguous entries for cursor $cursor',
  async ({ cursor, rows, returned, match, direction }) => {
    aggregate.mockResolvedValue(rows.map(ayah));

    await expect(
      getBookPage('uthmani', { limit: 2, ...cursor })
    ).resolves.toEqual({
      data: returned.map(ayah),
      prevCursor: returned[0],
      nextCursor: returned[1],
      hasPrevious: true,
      hasNext: true,
    });
    expect(aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([
        { $match: { uuid: match } },
        { $sort: { uuid: direction } },
        { $limit: 2 },
      ])
    );
  }
);

it.each([
  [QuranDivisionType.Surah, 8],
  [QuranDivisionType.Juz, 149],
  [QuranDivisionType.Manzil, 670],
  [QuranDivisionType.Ruku, 8],
  [QuranDivisionType.Hizb, 33],
] as const)(
  'starts at the bundled first ayah of a %s',
  async (divisionType, start) => {
    aggregate.mockResolvedValue([ayah(start)]);
    await expect(
      getBookPage('uthmani', { limit: 1, divisionNumber: 2, divisionType })
    ).resolves.toMatchObject({
      data: [ayah(start)],
      hasPrevious: true,
      hasNext: true,
    });
    expect(aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([{ $match: { uuid: { $gte: start } } }])
    );
  }
);

it('rejects a reading that skips the bundled first ayah of a surah', async () => {
  aggregate.mockResolvedValue([ayah(9)]);
  await expect(
    getBookPage('uthmani', {
      limit: 1,
      divisionNumber: 2,
      divisionType: QuranDivisionType.Surah,
    })
  ).rejects.toMatchObject({ statusCode: 500 });
});

it('returns no cursors for an empty page', async () => {
  aggregate.mockResolvedValue([]);
  await expect(
    getBookPage('uthmani', { limit: 2, afterUuid: QURAN_AYAH_COUNT })
  ).resolves.toEqual({
    data: [],
    nextCursor: null,
    prevCursor: null,
    hasNext: false,
    hasPrevious: false,
  });
});

it('returns the last ayah without requesting another page', async () => {
  aggregate.mockResolvedValue([ayah(QURAN_AYAH_COUNT)]);
  await expect(
    getBookPage('uthmani', { limit: 40, afterUuid: QURAN_AYAH_COUNT - 1 })
  ).resolves.toMatchObject({ data: [ayah(QURAN_AYAH_COUNT)], hasNext: false });
});

it.each([
  ['missing first ayah', [ayah(12), ayah(13)]],
  ['gap', [ayah(11), ayah(13)]],
  ['duplicate', [ayah(11), ayah(11)]],
  ['out of order', [ayah(12), ayah(11)]],
  ['missing text', [ayah(11), { uuid: 12 }]],
  ['blank text', [ayah(11), { uuid: 12, content: { text: ' ' } }]],
  ['changed text', [ayah(11), { uuid: 12, content: { text: 'Changed' } }]],
  ['truncated page', [ayah(11)]],
  ['empty page before the end', []],
])('rejects a page with %s', async (_description, rows) => {
  aggregate.mockResolvedValue(rows);
  await expect(
    getBookPage('uthmani', { limit: 2, afterUuid: 10 })
  ).rejects.toMatchObject({
    statusCode: 500,
    message: 'Reading text is incomplete',
  });
});

it('stops before pagination when the requested division does not exist', async () => {
  await expect(
    getBookPage('uthmani', {
      limit: 2,
      divisionNumber: 115,
      divisionType: QuranDivisionType.Surah,
    })
  ).rejects.toMatchObject({
    statusCode: 404,
    message: 'Reading division not found',
  });
  expect(aggregate).not.toHaveBeenCalled();
});
