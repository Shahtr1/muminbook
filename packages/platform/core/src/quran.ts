export const QURAN_AYAH_COUNT = 6236;
export const QURAN_TAWBAH_FIRST_AYAH = 1236;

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
  [QuranDivisionType.Ruku]: 556,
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
