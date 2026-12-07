export enum QuranDivisionType {
  Surah = 'surah',
  Juz = 'juz',
  Manzil = 'manzil',
  Ruku = 'ruku',
  Hizb = 'hizb',
}

export interface QuranStructure {
  surah: { surah: number; totalAyat: number }[];
  juz: { juz: number; totalAyat: number }[];
  manzil: { manzil: number; totalAyat: number }[];
  hizb: { hizb: number; totalAyat: number }[];
  ruku: { ruku: number; totalAyat: number }[];
}
