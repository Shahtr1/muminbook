import { QURAN_AYAH_COUNT } from '@muminbook/core';
import SurahModel from '../models/surah.model.js';
import JuzModel from '../models/juz.model.js';
import QuranModel from '../models/quran.model.js';
import { getBundledQuranStructure } from '../services/quran-source.js';
import { log } from '../../../utils/log.js';
import { UuidMap } from '@muminbook/server/constants/ids';
import { juzListApi } from './juzListApi.js';
import { surahsApi } from './surahsApi.js';
import { initCollection } from './initCollection.js';

const initJuz = async (): Promise<UuidMap> => {
  return initCollection(JuzModel, juzListApi, 'Juz');
};

const initSurahs = async (): Promise<UuidMap> => {
  return initCollection(SurahModel, surahsApi, 'Surahs');
};

const initQuranStructure = async (
  juzMap: UuidMap,
  surahMap: UuidMap
): Promise<void> => {
  const rawQuran = getBundledQuranStructure();
  const structuralDocs = rawQuran.map((ayah) => {
    const surahId = surahMap.get(ayah.surahId);
    const juzId = juzMap.get(ayah.juzId);

    if (!surahId) {
      throw new Error(`Missing surahId mapping for uuid ${ayah.uuid}`);
    }

    if (!juzId) {
      throw new Error(`Missing juzId mapping for uuid ${ayah.uuid}`);
    }

    return {
      uuid: ayah.uuid,
      surahId,
      ayahNumber: ayah.sno,
      juzId,
      manzil: ayah.manzil,
      ruku: ayah.ruku,
      hizbQuarter: ayah.hizbQuarter,
      surahStart: ayah.surahStart,
      sajda: ayah.sajda,
    };
  });

  const existing = await QuranModel.find()
    .select('uuid surahId ayahNumber juzId manzil ruku hizbQuarter surahStart')
    .sort({ uuid: 1 })
    .lean();
  if (existing.length) {
    const mismatch = structuralDocs.find((expected, index) => {
      const saved = existing[index];
      return (
        !saved ||
        saved.uuid !== expected.uuid ||
        !saved.surahId?.equals(expected.surahId) ||
        !saved.juzId?.equals(expected.juzId) ||
        saved.ayahNumber !== expected.ayahNumber ||
        saved.surahStart !== expected.surahStart ||
        saved.manzil !== expected.manzil ||
        saved.ruku !== expected.ruku ||
        saved.hizbQuarter !== expected.hizbQuarter
      );
    });
    if (mismatch || existing.length !== structuralDocs.length) {
      throw new Error(
        `Stored Quran structure differs from the bundled structure at ayah ${mismatch?.uuid ?? QURAN_AYAH_COUNT}.`
      );
    }
    log.info(
      `Quran structure already initialized (${existing.length} entries verified).`
    );
    return;
  }

  await QuranModel.insertMany(structuralDocs);

  const count = await QuranModel.countDocuments();

  if (count !== rawQuran.length) {
    throw new Error(
      `Quran structure mismatch after insert. Expected ${rawQuran.length}, got ${count}`
    );
  }

  log.success(`Quran structure initialized successfully (${count} ayahs).`);
};

const initQuran = async (): Promise<void> => {
  try {
    const [juzMap, surahMap] = await Promise.all([initJuz(), initSurahs()]);

    await initQuranStructure(juzMap, surahMap);
  } catch (error) {
    log.error('Error initializing Quran structure:', error);
    process.exit(1);
  }
};

export default initQuran;
