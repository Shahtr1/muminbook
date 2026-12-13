import { QURAN_AYAH_COUNT, QuranDivisionType } from '@muminbook/core';
import { beforeEach, expect, it, vi } from 'vitest';
import { getBookPage } from '../services/get-book-page.service.js';
import QuranModel from '../models/quran.model.js';
import { getActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';
import {
  getBundledQuranStructure,
  indexQuranStructure,
  readBundledText,
} from '../services/quran-source.js';

vi.mock('../models/quran.model', () => ({ default: { aggregate: vi.fn() } }));
vi.mock('../services/get-active-quran-dataset.service', () => ({
  getActiveQuranDataset: vi.fn(),
}));

const aggregate = vi.mocked(QuranModel.aggregate);
const edition = readBundledText('json/quran');
const ayah = (uuid: number) => ({
  uuid,
  content: { text: edition.get(uuid)?.ayah },
});

beforeEach(() => {
  aggregate.mockReset();
  vi.mocked(getActiveQuranDataset).mockReset();
});

it('replaces the Arabic reading and its navigation with the published dataset', async () => {
  aggregate.mockResolvedValue([ayah(1), ayah(2)]);
  const words = [{ position: 1, text: 'بِسْمِ', char_type_name: 'word' as const }];
  const source = getBundledQuranStructure().map((row) => ({
    ...row,
    sajda: null,
    ruku: row.uuid === 1 ? 8 : row.ruku,
    ayah: 'بِسْمِ',
    words,
    audioUrl: 'https://verses.quran.foundation/Alafasy/mp3/001001.mp3',
    audioRecitationId: 7,
    audioSegments: [[0, 1, 5, 50]],
  }));
  vi.mocked(getActiveQuranDataset).mockResolvedValue({
    structure: indexQuranStructure(source),
    juzIds: new Map(),
    counts: { surah: [], juz: [], manzil: [], hizb: [], ruku: [] },
  });

  const page = await getBookPage('uthmani', { limit: 2, context: 'true' });
  expect(page.data[0]).toMatchObject({
    content: { text: 'بِسْمِ', script: 'indopak-nastaleeq' },
    passage: { divisions: { ruku: 8 } },
    words,
    audioSegments: [[0, 1, 5, 50]],
    audioRecitationId: 7,
    sajda: null,
  });

  const translation = readBundledText('json/sahih-international');
  const translatedAyah = (uuid: number) => ({
    uuid,
    content: { text: translation.get(uuid)?.ayah },
  });
  aggregate.mockResolvedValue([translatedAyah(1), translatedAyah(2)]);
  await expect(
    getBookPage('sahih', { limit: 2, context: 'true' })
  ).resolves.toMatchObject({
    data: [
      { ...translatedAyah(1), passage: { divisions: { ruku: 8 } } },
      translatedAyah(2),
    ],
  });
});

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

it('returns all of An-Nas with earlier context and no later page', async () => {
  aggregate.mockResolvedValue(
    Array.from({ length: 18 }, (_, index) => ayah(6219 + index))
  );

  const page = await getBookPage('uthmani', {
    limit: 40,
    context: 'true',
    divisionType: QuranDivisionType.Surah,
    divisionNumber: 114,
  });

  expect(page).toMatchObject({
    anchorUuid: 6231,
    prevCursor: 6219,
    nextCursor: 6236,
    hasPrevious: true,
    hasNext: false,
  });
  expect(
    page.data
      .filter(({ passage }) => passage.divisions.surah === 114)
      .map(({ uuid }) => uuid)
  ).toEqual([6231, 6232, 6233, 6234, 6235, 6236]);
});

it.each([
  [QuranDivisionType.Surah, 1, 1, 1, false],
  [QuranDivisionType.Surah, 2, 8, 1, false],
  [QuranDivisionType.Surah, 108, 6205, 6193, true],
  [QuranDivisionType.Juz, 2, 149, 137, true],
  [QuranDivisionType.Manzil, 2, 670, 658, true],
  [QuranDivisionType.Ruku, 556, 6231, 6219, true],
] as const)(
  'resolves contextual %s %s and fills forward across short divisions',
  async (divisionType, divisionNumber, anchorUuid, first, hasPrevious) => {
    const last = Math.min(anchorUuid + 4, QURAN_AYAH_COUNT);
    aggregate.mockResolvedValue(
      Array.from({ length: last - first + 1 }, (_, index) =>
        ayah(first + index)
      )
    );
    const page = await getBookPage('uthmani', {
      divisionType,
      divisionNumber,
      context: 'true',
      limit: 5,
    });
    expect(page).toMatchObject({
      anchorUuid,
      prevCursor: first,
      nextCursor: last,
      hasPrevious,
    });
    expect(page.data[0].uuid).toBe(first);
    if (divisionNumber === 108)
      expect(page.data[page.data.length - 1].passage.divisions.surah).toBe(109);
  }
);

it('uses full Hizb numbering for contextual jumps and identifies overlapping openings', async () => {
  aggregate
    .mockResolvedValueOnce(
      Array.from({ length: 13 }, (_, index) => ayah(70 + index))
    )
    .mockResolvedValueOnce([ayah(148), ayah(147)]);

  const page = await getBookPage('uthmani', {
    limit: 1,
    context: 'true',
    divisionType: QuranDivisionType.Hizb,
    divisionNumber: 2,
  });
  expect(page).toMatchObject({ anchorUuid: 82 });
  expect(page.data[page.data.length - 1]?.passage).toMatchObject({
    ayahNumber: 75,
    divisions: { surah: 2, hizb: 2 },
    starts: expect.arrayContaining([QuranDivisionType.Hizb]),
  });

  const previous = await getBookPage('uthmani', {
    limit: 2,
    context: 'true',
    beforeUuid: 149,
  });
  expect(previous.data.map(({ uuid }) => uuid)).toEqual([147, 148]);
  expect(previous.prevCursor).toBe(147);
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
    message: 'Book text is incomplete',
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
