export const QURAN_AYAH_COUNT = 6236;
export const QURAN_TAWBAH_FIRST_AYAH = 1236;

/** Resolve a surah-relative ayah to the Quran-wide identity used by readers. */
export function quranAyahUuid(
  surahs: readonly { uuid: number; totalAyat: number }[],
  surahNumber: number,
  ayah: number
) {
  if (!Number.isSafeInteger(ayah) || ayah < 1) return;
  let previousAyat = 0;
  const ordered = [...surahs].sort((a, b) => a.uuid - b.uuid);
  for (const [index, surah] of ordered.entries()) {
    if (
      surah.uuid !== index + 1 ||
      !Number.isSafeInteger(surah.totalAyat) ||
      surah.totalAyat < 1
    )
      return;
    if (surah.uuid === surahNumber)
      return ayah <= surah.totalAyat ? previousAyat + ayah : undefined;
    previousAyat += surah.totalAyat;
  }
}

export const READING_TEXT_SCALE = {
  min: 70,
  max: 160,
  default: 100,
  step: 10,
} as const;

export enum QuranDivisionType {
  Surah = 'surah',
  Juz = 'juz',
  Manzil = 'manzil',
  Ruku = 'ruku',
  Hizb = 'hizb',
}

export interface QuranPassage {
  uuid: number;
  ayahNumber: number;
  divisions: Record<QuranDivisionType, number>;
  starts: QuranDivisionType[];
}

export const QURAN_DIVISION_COUNTS = {
  [QuranDivisionType.Surah]: 114,
  [QuranDivisionType.Juz]: 30,
  [QuranDivisionType.Manzil]: 7,
  [QuranDivisionType.Hizb]: 60,
  [QuranDivisionType.Ruku]: 558,
} as const;

export const QURAN_COLORED_DIVISIONS = [
  QuranDivisionType.Juz,
  QuranDivisionType.Manzil,
  QuranDivisionType.Hizb,
  QuranDivisionType.Ruku,
] as const;

export type QuranColorDivision = (typeof QURAN_COLORED_DIVISIONS)[number];
export type QuranDivisionColors = Record<QuranColorDivision, string>;

export interface QuranStructure {
  surah: { surah: number; totalAyat: number }[];
  juz: { juz: number; totalAyat: number }[];
  manzil: { manzil: number; totalAyat: number }[];
  hizb: { hizb: number; totalAyat: number }[];
  ruku: { ruku: number; totalAyat: number }[];
}

export interface TranslationFootnote {
  id: number;
  text: string;
  offset: number;
  marker: string;
}
