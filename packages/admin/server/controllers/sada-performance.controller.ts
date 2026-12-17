import catchErrors from '@muminbook/server/utils/catchErrors';
import { readSadaPerformance } from '../services/sada-performance.service.js';

export const getSadaPerformance = catchErrors(async (_req, res) => {
  res.json(await readSadaPerformance());
});
