import { suhufPerformanceHistorySchema } from '../schemas/suhuf-performance.schema.js';
import { createPerformanceReader } from './performance-history.service.js';

const historyUrl =
  'https://raw.githubusercontent.com/Shahtr1/muminbook/refs/heads/feature/suhuf-performance-results/suhuf-backend.json';

export function createSuhufPerformanceReader(fetchHistory = fetch) {
  return createPerformanceReader(
    historyUrl,
    suhufPerformanceHistorySchema,
    fetchHistory
  );
}

export const readSuhufPerformance = createSuhufPerformanceReader();
