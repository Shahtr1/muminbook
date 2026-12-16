import type {
  SuhufPerformanceResponse,
  SuhufPerformanceHistory,
} from '@muminbook/core';
import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import { suhufPerformanceHistorySchema } from '../schemas/suhuf-performance.schema.js';

const historyUrl =
  'https://raw.githubusercontent.com/Shahtr1/muminbook/refs/heads/feature/suhuf-performance-results/suhuf-backend.json';
const cacheMs = 5 * 60_000;
const maxBytes = 128 * 1024;

async function readHistory(response: Response) {
  if (!response.ok || !response.body) throw new Error('Report unavailable');
  const decoder = new TextDecoder();
  let bytes = 0;
  let json = '';
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > maxBytes) throw new Error('Report exceeds the size limit');
    json += decoder.decode(chunk, { stream: true });
  }
  return suhufPerformanceHistorySchema.parse(
    JSON.parse(json + decoder.decode())
  );
}

export function createSuhufPerformanceReader(fetchHistory = fetch) {
  let cached: SuhufPerformanceHistory | undefined;
  let expiresAt = 0;
  let pending: Promise<SuhufPerformanceResponse> | undefined;

  async function refresh(): Promise<SuhufPerformanceResponse> {
    try {
      const response = await fetchHistory(historyUrl, {
        signal: AbortSignal.timeout(5_000),
        redirect: 'error',
      });
      const history: SuhufPerformanceHistory =
        response.status === 404 && !cached?.runs.length
          ? { version: 1, runs: [] }
          : await readHistory(response);
      cached = {
        ...history,
        runs: history.runs.sort((a, b) =>
          b.measuredAt.localeCompare(a.measuredAt)
        ),
      };
      expiresAt = Date.now() + cacheMs;
      return { ...cached, sourceUnavailable: false };
    } catch {
      appAssert(
        cached,
        SERVICE_UNAVAILABLE,
        'Performance reports are temporarily unavailable'
      );
      return { ...cached, sourceUnavailable: true };
    }
  }

  return () => {
    if (cached && Date.now() < expiresAt) {
      return Promise.resolve({ ...cached, sourceUnavailable: false });
    }
    pending ??= refresh().finally(() => {
      pending = undefined;
    });
    return pending;
  };
}

export const readSuhufPerformance = createSuhufPerformanceReader();
