import { QURAN_AYAH_COUNT, QuranDivisionType } from '@muminbook/core';
import { loadJSONFiles } from '../../../utils/loadJSONFiles.js';

export const bundledReadingEditions = [
  { folder: 'json/quran', category: 'quran', source: 'uthmani', locale: 'ar' },
  {
    folder: 'json/sahih-international',
    category: 'translation',
    source: 'sahih',
    locale: 'en',
    parseFootnotes: true,
  },
] as const;

type BundledAyah = {
  uuid: number;
  sno: number;
  surahId: number;
  juzId: number;
  manzil: number;
  ruku: number;
  hizbQuarter: number;
  surahStart: boolean;
  sajda: { recommended: boolean; obligatory: boolean };
};

const divisionField = {
  [QuranDivisionType.Surah]: 'surahId',
  [QuranDivisionType.Juz]: 'juzId',
  [QuranDivisionType.Manzil]: 'manzil',
  [QuranDivisionType.Ruku]: 'ruku',
  [QuranDivisionType.Hizb]: 'hizbQuarter',
} as const;

function readBundledStructure() {
  const ayahs: BundledAyah[] = loadJSONFiles('json/quran').sort(
    (a, b) => a.uuid - b.uuid
  );
  if (
    ayahs.length !== QURAN_AYAH_COUNT ||
    ayahs.some(({ uuid }, index) => uuid !== index + 1)
  ) {
    throw new Error(
      'Bundled Quran structure has missing or duplicate ayah IDs.'
    );
  }

  const starts = new Map<string, number>();
  for (const ayah of ayahs) {
    for (const [type, field] of Object.entries(divisionField)) {
      const key = `${type}:${ayah[field]}`;
      if (!starts.has(key)) starts.set(key, ayah.uuid);
    }
  }
  return { ayahs, starts };
}

let structure: ReturnType<typeof readBundledStructure> | undefined;

export function getBundledQuranStructure() {
  return (structure ??= readBundledStructure()).ayahs;
}

export function getQuranDivisionStart(type: QuranDivisionType, number: number) {
  return (structure ??= readBundledStructure()).starts.get(`${type}:${number}`);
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
