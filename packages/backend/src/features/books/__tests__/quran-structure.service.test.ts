import { expect, it, vi } from 'vitest';
import { requireActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';
import { getQuranStructureCounts } from '../services/get-quran-structure.service.js';
import { indexQuranStructure } from '../services/quran-source.js';
import { quranAyat } from './fixtures/quran-ayat.js';

vi.mock('../services/get-active-quran-dataset.service.js', () => ({
  requireActiveQuranDataset: vi.fn(),
}));

it('returns the published Quran division counts', async () => {
  const counts = {
    surah: [{ surah: 1, totalAyat: 7 }],
    juz: [{ juz: 1, totalAyat: 148 }],
    manzil: [],
    ruku: [],
    hizb: [],
  };
  vi.mocked(requireActiveQuranDataset).mockResolvedValue({
    structure: indexQuranStructure(quranAyat),
    surahIds: new Map(),
    juzIds: new Map(),
    counts,
  });
  await expect(getQuranStructureCounts()).resolves.toBe(counts);
});
