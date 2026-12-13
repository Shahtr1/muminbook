import {
  QURAN_AYAH_COUNT,
  QuranDivisionType,
  type QuranPassage,
} from '@muminbook/core';
import { loadJSONFiles } from '../../../utils/loadJSONFiles.js';

export const bundledReadingEditions = [
  {
    folder: 'json/sahih-international',
    category: 'translation',
    source: 'sahih',
    locale: 'en',
    parseFootnotes: true,
  },
] as const;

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

type BundledText = { uuid: number; ayah: string; footnotes?: string };

const bundledTextByFolder = new Map<string, Map<number, BundledText>>();

export function readBundledText(folder: string) {
  const cached = bundledTextByFolder.get(folder);
  if (cached) return cached;

  const rows: BundledText[] = loadJSONFiles(folder);
  const byUuid = new Map<number, BundledText>();
  for (const ayah of rows) {
    if (
      !Number.isSafeInteger(ayah.uuid) ||
      ayah.uuid < 1 ||
      ayah.uuid > QURAN_AYAH_COUNT ||
      byUuid.has(ayah.uuid)
    ) {
      throw new Error(
        `Unexpected or duplicate ayah ${ayah.uuid} in "${folder}".`
      );
    }
    if (typeof ayah.ayah !== 'string' || !ayah.ayah.trim()) {
      throw new Error(`Missing ayah text at ${ayah.uuid} in "${folder}".`);
    }
    byUuid.set(ayah.uuid, ayah);
  }
  if (byUuid.size !== QURAN_AYAH_COUNT) {
    throw new Error(`Missing ayah IDs in "${folder}".`);
  }
  bundledTextByFolder.set(folder, byUuid);
  return byUuid;
}
