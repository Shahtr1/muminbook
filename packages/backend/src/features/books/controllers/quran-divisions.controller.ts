import { OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import JuzModel from '../models/juz.model.js';
import SurahModel from '../models/surah.model.js';
import { getQuranStructureCounts } from '../services/get-quran-structure.service.js';

export const getSurahHandler = catchErrors(async (_req, res) => {
  const surahs = await SurahModel.find().sort({ uuid: 1 });
  return res.status(OK).json(surahs);
});

export const getJuzHandler = catchErrors(async (_req, res) => {
  const juz = await JuzModel.find().sort({ uuid: 1 });
  return res.status(OK).json(juz);
});

export const getQuranStructureHandler = catchErrors(async (_req, res) => {
  const counts = await getQuranStructureCounts();
  return res.status(OK).json(counts);
});
