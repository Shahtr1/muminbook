import { expect, it } from 'vitest';
import { QuranDivisionType, isWithinLastDays } from '../index.js';

it('exports the division identifiers used in URLs and persisted selections', () => {
  expect(QuranDivisionType).toEqual({
    Surah: 'surah',
    Juz: 'juz',
    Manzil: 'manzil',
    Ruku: 'ruku',
    Hizb: 'hizb',
  });
});

it('exposes the date helpers from the public entry point', () => {
  expect(isWithinLastDays(new Date().toISOString(), 1)).toBe(true);
});
