import { expect, it } from 'vitest';
import { quranAyahUuid } from '../quran.js';

const surahs = [
  { uuid: 2, totalAyat: 286 },
  { uuid: 1, totalAyat: 7 },
];

it('resolves the first and last ayat of a surah with unordered metadata', () => {
  expect(quranAyahUuid(surahs, 2, 1)).toBe(8);
  expect(quranAyahUuid(surahs, 2, 286)).toBe(293);
  expect(surahs[0].uuid).toBe(2);
});

it('rejects missing preceding surahs and out-of-range ayat', () => {
  expect(quranAyahUuid(surahs.slice(0, 1), 2, 1)).toBeUndefined();
  expect(quranAyahUuid(surahs, 2, 287)).toBeUndefined();
  expect(quranAyahUuid(surahs, 1, 0)).toBeUndefined();
  expect(quranAyahUuid(surahs, 1, 1.5)).toBeUndefined();
});
