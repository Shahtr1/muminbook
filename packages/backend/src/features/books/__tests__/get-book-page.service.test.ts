import { QURAN_AYAH_COUNT, QuranDivisionType } from '@muminbook/core';
import { beforeEach, expect, it, vi } from 'vitest';
import { QuranSyncStateModel } from '../models/quran-sync.model.js';
import { SyncedQuranTranslationModel } from '../models/synced-quran-translation.model.js';
import { requireActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';
import { getBookPage } from '../services/get-book-page.service.js';
import { indexQuranStructure } from '../services/quran-source.js';
import { quranAyat } from './fixtures/quran-ayat.js';

vi.mock('../models/quran-sync.model.js', () => ({
  IBN_KATHIR_SYNC_STATE_ID: 'quran-foundation:ibn-kathir',
  SAHIH_SYNC_STATE_ID: 'quran-foundation:sahih',
  QuranSyncStateModel: { findById: vi.fn() },
}));
vi.mock('../models/synced-quran-translation.model.js', () => ({
  SyncedQuranTranslationModel: { find: vi.fn() },
}));
vi.mock('../services/get-active-quran-dataset.service.js', () => ({
  requireActiveQuranDataset: vi.fn(),
}));

const dataset = {
  structure: indexQuranStructure(quranAyat),
  surahIds: new Map(),
  juzIds: new Map(),
  counts: { surah: [], juz: [], manzil: [], ruku: [], hizb: [] },
};
const find = vi.mocked(SyncedQuranTranslationModel.find);
const translatedAyah = (uuid: number) => ({
  uuid,
  text: `Translation ${uuid}`,
  footnotes: [{ id: uuid, text: `Note ${uuid}`, offset: 1, marker: '1' }],
});
const storedPage = (page: object[]) => {
  const sort = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(page) }),
  });
  find.mockReturnValue({ sort } as unknown as ReturnType<
    typeof SyncedQuranTranslationModel.find
  >);
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(QuranSyncStateModel.findById).mockReturnValue({
    lean: vi.fn().mockResolvedValue({ generation: 'synced-sahih' }),
  } as unknown as ReturnType<typeof QuranSyncStateModel.findById>);
  vi.mocked(requireActiveQuranDataset).mockResolvedValue(dataset);
});

it('serves Arabic words and audio directly from the synced dataset', async () => {
  const words = [{ position: 1, char_type_name: 'word' as const, text: 'بِسْمِ' }];
  const ayat = quranAyat.map((ayah) =>
    ayah.uuid === 1
      ? {
          ...ayah,
          ayah: 'بِسْمِ',
          words,
        }
      : ayah
  );
  vi.mocked(requireActiveQuranDataset).mockResolvedValue({
    ...dataset,
    structure: indexQuranStructure(ayat),
  });
  const page = await getBookPage('indopak', { limit: 1, context: 'true' });
  expect(page.data[0]).toMatchObject({
    _id: '1',
    content: { text: 'بِسْمِ', script: 'indopak-nastaleeq' },
    words,
    passage: { divisions: { surah: 1 } },
  });
  expect(find).not.toHaveBeenCalled();
});

it.each([
  [{ afterUuid: 10 }, [11, 12]],
  [{ beforeUuid: 10 }, [8, 9]],
  [{ beforeUuid: 10000 }, [6235, 6236]],
  [{ afterUuid: QURAN_AYAH_COUNT }, []],
])('returns the ordered window for %j', async (cursor, expected) => {
  const page = await getBookPage('indopak', { limit: 2, ...cursor });
  expect(page.data.map(({ uuid }) => uuid)).toEqual(expected);
  expect(page.data.map(({ _id }) => _id)).toEqual(expected.map(String));
  expect(page.prevCursor).toBe(expected[0] ?? null);
  const last = expected[expected.length - 1];
  expect(page.nextCursor).toBe(last ?? null);
  expect(page.hasNext).toBe(last !== undefined && last < QURAN_AYAH_COUNT);
});

it.each([
  [QuranDivisionType.Surah, 2, 8],
  [QuranDivisionType.Juz, 2, 149],
  [QuranDivisionType.Hizb, 2, 82],
])('jumps to %s %d', async (divisionType, divisionNumber, expected) => {
  const page = await getBookPage('indopak', {
    limit: 1,
    divisionType,
    divisionNumber,
  });
  expect(page.data.map(({ uuid }) => uuid)).toEqual([expected]);
});

it('provides earlier context and stops at the final ayah', async () => {
  const page = await getBookPage('indopak', {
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
      .filter(({ passage }) => passage?.divisions.surah === 114)
      .map(({ uuid }) => uuid)
  ).toEqual([6231, 6232, 6233, 6234, 6235, 6236]);
});

it('returns a 404 for a missing division', async () => {
  await expect(
    getBookPage('indopak', {
      limit: 1,
      divisionType: QuranDivisionType.Surah,
      divisionNumber: 115,
    })
  ).rejects.toMatchObject({ statusCode: 404 });
  expect(find).not.toHaveBeenCalled();
});

it('fetches Sahih text by the ayah IDs in the synced page', async () => {
  storedPage([translatedAyah(149), translatedAyah(150)]);
  const page = await getBookPage('sahih', {
    limit: 2,
    afterUuid: 148,
    context: 'true',
  });
  expect(page.data[0]).toMatchObject({
    uuid: 149,
    content: translatedAyah(149),
    passage: { divisions: { juz: 2 } },
  });
  expect(find).toHaveBeenCalledWith({
    uuid: { $gte: 149, $lte: 150 },
    generation: { $eq: 'synced-sahih' },
  });
});

it.each([
  [[translatedAyah(12), translatedAyah(13)]],
  [[translatedAyah(11), translatedAyah(11)]],
  [[translatedAyah(12), translatedAyah(11)]],
  [[translatedAyah(11), { uuid: 12, text: ' ' }]],
  [[translatedAyah(11)]],
])('rejects an incomplete translation page', async (rows) => {
  storedPage(rows);
  await expect(
    getBookPage('sahih', { limit: 2, afterUuid: 10 })
  ).rejects.toMatchObject({
    statusCode: 500,
    message: 'Book text is incomplete',
  });
});

it('returns a retryable response when the translation has no active snapshot', async () => {
  vi.mocked(QuranSyncStateModel.findById).mockReturnValue({
    lean: vi.fn().mockResolvedValue(null),
  } as unknown as ReturnType<typeof QuranSyncStateModel.findById>);
  await expect(getBookPage('sahih', { limit: 1 })).rejects.toMatchObject({
    statusCode: 503,
  });
  expect(find).not.toHaveBeenCalled();
});
