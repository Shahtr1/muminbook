import { OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { getQuranDashboard } from '../services/quran-dashboard.service.js';
import { quranDashboardQuery } from '../schemas/quran-dashboard.schema.js';

export const getQuranDashboardHandler = catchErrors(async (req, res) => {
  const { day } = quranDashboardQuery.parse(req.query);
  return res.status(OK).json(await getQuranDashboard(day));
});
