import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import SurahModel from './models/surah.model.js';

export const getSurahHandler = catchErrors(async (req, res) => {
  const surahs = await SurahModel.find().sort({ uuid: 1 });
  return res.status(OK).json(surahs);
});
