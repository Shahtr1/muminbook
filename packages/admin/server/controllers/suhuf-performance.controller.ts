import catchErrors from '@muminbook/server/utils/catchErrors';
import { readSuhufPerformance } from '../services/suhuf-performance.service.js';

export const getSuhufPerformance = catchErrors(async (_req, res) => {
  res.json(await readSuhufPerformance());
});
