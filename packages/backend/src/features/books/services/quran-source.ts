import {
  QURAN_AYAH_COUNT,
  QuranDivisionType,
  type QuranPassage,
} from '@muminbook/core';

type QuranAyahStructure = {
  uuid: number;
  sno: number; // Position within the surah
  surahId: number; // Position within the whole Quran
  juzId: number;
  manzil: number;
  ruku: number;
  hizbQuarter: number;
};

export function indexQuranStructure<T extends QuranAyahStructure>(ayat: T[]) {
  if (
    ayat.length !== QURAN_AYAH_COUNT ||
    ayat.some(({ uuid }, index) => uuid !== index + 1)
  ) {
    throw new Error('Quran structure has missing or duplicate ayah IDs.');
  }

  const divisionStarts = new Map<string, number>();
  const passages: QuranPassage[] = [];
  for (const ayah of ayat) {
    const divisions = {
      [QuranDivisionType.Surah]: ayah.surahId,
      [QuranDivisionType.Juz]: ayah.juzId,
      [QuranDivisionType.Manzil]: ayah.manzil,
      [QuranDivisionType.Ruku]: ayah.ruku,
      [QuranDivisionType.Hizb]: Math.ceil(ayah.hizbQuarter / 4),
    };
    const passageStarts: QuranDivisionType[] = [];
    for (const type of Object.values(QuranDivisionType)) {
      const key = `${type}:${divisions[type]}`;
      if (!divisionStarts.has(key)) {
        divisionStarts.set(key, ayah.uuid);
        passageStarts.push(type);
      }
    }
    passages.push({
      uuid: ayah.uuid,
      ayahNumber: ayah.sno,
      divisions,
      starts: passageStarts,
    });
  }
  return { ayat, divisionStarts, passages };
}
