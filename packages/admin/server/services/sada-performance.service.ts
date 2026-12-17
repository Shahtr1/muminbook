import { sadaPerformanceHistorySchema } from '../schemas/sada-performance.schema.js';
import { createPerformanceReader } from './performance-history.service.js';

const historyUrl =
  'https://raw.githubusercontent.com/Shahtr1/muminbook/refs/heads/feature/sada-performance-results/sada-frontend.json';

export const readSadaPerformance = createPerformanceReader(
  historyUrl,
  sadaPerformanceHistorySchema
);
