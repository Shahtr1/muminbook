import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import JuzModel from './models/juz.model.js';

export const getJuzHandler = catchErrors(async (req, res) => {
  const juz = await JuzModel.find().sort({ uuid: 1 });
  return res.status(OK).json(juz);
});
