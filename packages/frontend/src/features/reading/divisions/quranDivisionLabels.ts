import { QuranDivisionType } from '@muminbook/shared';

/**
 * Ordered list for iteration (UI rendering)
 */
export const QURAN_DIVISION_TYPES = Object.freeze(
  Object.values(QuranDivisionType)
);

/**
 * Optional label mapping (clean UI separation)
 */
export const QURAN_DIVISION_LABELS = Object.freeze({
  [QuranDivisionType.Surah]: 'Surah',
  [QuranDivisionType.Juz]: 'Juz',
  [QuranDivisionType.Manzil]: 'Manzil',
  [QuranDivisionType.Ruku]: 'Ruku',
  [QuranDivisionType.Hizb]: 'Hizb',
});
