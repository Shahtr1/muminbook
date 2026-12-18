import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  readSadaPerformance,
  readSuhufPlaybackPerformance,
} from '../services/sada-performance.service.js';

export const getSadaPerformance = catchErrors(async (_req, res) => {
  res.json(await readSadaPerformance());
});

export const getSuhufPlaybackPerformance = catchErrors(async (_req, res) => {
  res.json(await readSuhufPlaybackPerformance());
});
