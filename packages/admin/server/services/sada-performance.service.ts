import {
  sadaPerformanceHistorySchema,
  suhufPlaybackPerformanceHistorySchema,
} from '../schemas/sada-performance.schema.js';
import { createPerformanceReader } from './performance-history.service.js';

const historyRoot =
  'https://raw.githubusercontent.com/Shahtr1/muminbook/refs/heads/feature/sada-performance-results';

export const readSadaPerformance = createPerformanceReader(
  `${historyRoot}/sada-frontend.json`,
  sadaPerformanceHistorySchema
);

export const readSuhufPlaybackPerformance = createPerformanceReader(
  `${historyRoot}/suhuf-playback.json`,
  suhufPlaybackPerformanceHistorySchema
);
