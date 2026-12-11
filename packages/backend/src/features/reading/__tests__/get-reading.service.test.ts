import { QuranDivisionType } from '@muminbook/core';
import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import { getReading } from '../get-reading.service.js';
import QuranModel from '../models/quran.model.js';

const { sort, lean, findSurah, findJuz } = vi.hoisted(() => ({
  sort: vi.fn(),
  lean: vi.fn(),
  findSurah: vi.fn(),
  findJuz: vi.fn(),
}));

vi.mock('../models/quran.model', () => ({
  default: {
    aggregate: vi.fn(),
    exists: vi.fn(),
    findOne: vi.fn(() => ({ sort })),
  },
}));
vi.mock('../models/surah.model', () => ({ default: { findOne: findSurah } }));
vi.mock('../models/juz.model', () => ({ default: { findOne: findJuz } }));

const aggregate = vi.mocked(QuranModel.aggregate);
const exists = vi.mocked(QuranModel.exists);
const divisionId = new Types.ObjectId();

beforeEach(() => {
  vi.resetAllMocks();
  sort.mockReturnValue({ lean });
});

it.each([
  {
    cursor: { afterUuid: 10 },
    rows: [11, 12, 13],
    returned: [11, 12],
    match: { $gt: 10 },
    direction: 1,
  },
  {
    cursor: { beforeUuid: 10 },
    rows: [9, 8, 7],
    returned: [8, 9],
    match: { $lt: 10 },
    direction: -1,
  },
])(
  'keeps contiguous entries for cursor $cursor',
  async ({ cursor, rows, returned, match, direction }) => {
    aggregate.mockResolvedValue(rows.map((uuid) => ({ uuid })));
    exists
      .mockResolvedValueOnce({ _id: new Types.ObjectId() })
      .mockResolvedValueOnce(null);

    await expect(
      getReading('uthmani', { limit: 2, ...cursor })
    ).resolves.toEqual({
      data: returned.map((uuid) => ({ uuid })),
      prevCursor: returned[0],
      nextCursor: returned[1],
      hasPrevious: true,
      hasNext: false,
    });
    expect(aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([
        { $match: { uuid: match } },
        { $sort: { uuid: direction } },
        { $limit: 3 },
      ])
    );
    expect(exists).toHaveBeenNthCalledWith(1, { uuid: { $lt: returned[0] } });
    expect(exists).toHaveBeenNthCalledWith(2, { uuid: { $gt: returned[1] } });
  }
);

it.each([
  [QuranDivisionType.Surah, { surahId: divisionId }],
  [QuranDivisionType.Juz, { juzId: divisionId }],
  [QuranDivisionType.Manzil, { manzil: 2 }],
  [QuranDivisionType.Ruku, { ruku: 2 }],
  [QuranDivisionType.Hizb, { hizbQuarter: 2 }],
] as const)(
  'starts at the first ayah of a %s',
  async (divisionType, filter) => {
    findSurah.mockResolvedValue({ _id: divisionId });
    findJuz.mockResolvedValue({ _id: divisionId });
    lean.mockResolvedValue({ uuid: 20 });
    aggregate.mockResolvedValue([{ uuid: 20 }]);
    exists.mockResolvedValue(null);

    await expect(
      getReading('uthmani', {
        limit: 1,
        divisionNumber: 2,
        divisionType,
      })
    ).resolves.toMatchObject({
      data: [{ uuid: 20 }],
      hasPrevious: false,
      hasNext: false,
    });
    expect(QuranModel.findOne).toHaveBeenCalledWith(filter);
    expect(sort).toHaveBeenCalledWith({ uuid: 1 });
    expect(aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([{ $match: { uuid: { $gte: 20 } } }])
    );
  }
);

it('returns no cursors for an empty page', async () => {
  aggregate.mockResolvedValue([]);
  await expect(
    getReading('uthmani', { limit: 2, afterUuid: 10 })
  ).resolves.toEqual({
    data: [],
    nextCursor: null,
    prevCursor: null,
    hasNext: false,
    hasPrevious: false,
  });
  expect(exists).not.toHaveBeenCalled();
});

it('stops before pagination when the requested division has no ayahs', async () => {
  lean.mockResolvedValue(null);
  await expect(
    getReading('uthmani', {
      limit: 2,
      divisionNumber: 1,
      divisionType: QuranDivisionType.Hizb,
    })
  ).rejects.toMatchObject({ statusCode: 404, message: 'No ayahs found' });
  expect(aggregate).not.toHaveBeenCalled();
});
