import { QURAN_AYAH_COUNT } from '@muminbook/core';
import { expect, it } from 'vitest';
import {
  indexQuranStructure,
  readBundledText,
} from '../services/quran-source.js';
import { quranAyat } from './fixtures/quran-ayat.js';

it('loads exactly one nonblank Sahih International entry per ayah', () => {
  const text = readBundledText('json/sahih-international');
  expect(text.size).toBe(QURAN_AYAH_COUNT);
  expect(text.get(6236)?.ayah.trim()).toBeTruthy();
});

it('rejects gaps and duplicate ayah IDs', () => {
  expect(() => indexQuranStructure(quranAyat.slice(1))).toThrow(
    'missing or duplicate'
  );
  expect(() =>
    indexQuranStructure([quranAyat[1], ...quranAyat.slice(1)])
  ).toThrow('missing or duplicate');
});

it('indexes full Hizb and simultaneous division starts', () => {
  const { passages, divisionStarts } = indexQuranStructure(quranAyat);
  expect(divisionStarts.get('surah:9')).toBe(1236);
  expect(divisionStarts.get('hizb:2')).toBe(82);
  expect(divisionStarts.get('juz:2')).toBe(149);
  expect(passages[148]).toEqual({
    uuid: 149,
    ayahNumber: 142,
    divisions: { surah: 2, juz: 2, manzil: 1, ruku: 18, hizb: 3 },
    starts: ['juz', 'ruku', 'hizb'],
  });
});
