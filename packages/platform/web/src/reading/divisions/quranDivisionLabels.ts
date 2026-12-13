import {
  QuranDivisionType,
  type QuranDivisionColors,
  type QuranPassage,
} from '@muminbook/core';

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

export function getDivisionOpening(
  passage: QuranPassage | undefined,
  type: QuranDivisionType,
  colors: QuranDivisionColors | undefined
) {
  if (type === QuranDivisionType.Surah || !passage?.starts.includes(type))
    return;
  const color = colors?.[type];
  if (color)
    return {
      label: `Start of ${QURAN_DIVISION_LABELS[type]} ${passage.divisions[type]}`,
      color,
    };
}
