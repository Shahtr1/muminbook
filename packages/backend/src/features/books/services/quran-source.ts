import {
  QURAN_AYAH_COUNT,
  QuranDivisionType,
  type QuranPassage,
} from '@muminbook/core';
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

export function indexQuranStructure<T extends Omit<BundledAyah, 'sajda'>>(
  ayahs: T[]
) {
  if (
    ayahs.length !== QURAN_AYAH_COUNT ||
    ayahs.some(({ uuid }, index) => uuid !== index + 1)
  ) {
    throw new Error('Quran structure has missing or duplicate ayah IDs.');
  }

  const starts = new Map<string, number>();
  const divisionStarts = new Map<string, number>();
  const passages: QuranPassage[] = [];
  for (const ayah of ayahs) {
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
    for (const [type, field] of Object.entries(divisionField)) {
      const key = `${type}:${ayah[field]}`;
      if (!starts.has(key)) starts.set(key, ayah.uuid);
    }
  }
  return { ayahs, starts, divisionStarts, passages };
}

let structure: ReturnType<typeof indexQuranStructure<BundledAyah>> | undefined;

function getBundledStructure() {
  return (structure ??= indexQuranStructure(
    (loadJSONFiles('json/quran') as BundledAyah[]).sort(
      (first, second) => first.uuid - second.uuid
    )
  ));
}

export function getBundledQuranStructure() {
  return getBundledStructure().ayahs;
}

export function getQuranDivisionStart(
  type: QuranDivisionType,
  number: number,
  fullHizb = false,
  {
    starts,
    divisionStarts,
  }: {
    starts: ReadonlyMap<string, number>;
    divisionStarts: ReadonlyMap<string, number>;
  } = getBundledStructure()
) {
  return (fullHizb ? divisionStarts : starts).get(`${type}:${number}`);
}

export function getQuranPassage(uuid: number) {
  return getBundledStructure().passages[uuid - 1];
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
