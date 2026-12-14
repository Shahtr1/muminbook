import JuzModel from '../models/juz.model.js';
import SurahModel from '../models/surah.model.js';
import { initCollection } from './initCollection.js';
import { juzListApi } from './juzListApi.js';
import { surahsApi } from './surahsApi.js';

export default async function initQuranCatalogs() {
  await Promise.all([
    initCollection(JuzModel, juzListApi, 'Juz'),
    initCollection(SurahModel, surahsApi, 'Surahs'),
  ]);
}
