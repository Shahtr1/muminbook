import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';

type History<Run> = { version: 1; runs: Run[] };
type Result<Run> = History<Run> & { sourceUnavailable: boolean };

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
  return JSON.parse(json + decoder.decode());
}

export function createPerformanceReader<Run extends { measuredAt: string }>(
  historyUrl: string,
  schema: { parse(input: unknown): History<Run> },
  fetchHistory = fetch
) {
  let cached: History<Run> | undefined;
  let expiresAt = 0;
  let pending: Promise<Result<Run>> | undefined;

  async function refresh(): Promise<Result<Run>> {
    try {
      const response = await fetchHistory(historyUrl, {
        signal: AbortSignal.timeout(5_000),
        redirect: 'error',
      });
      const history: History<Run> =
        response.status === 404 && !cached?.runs.length
          ? { version: 1, runs: [] }
          : schema.parse(await readHistory(response));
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
