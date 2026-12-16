import { suhufPerformanceOperations } from '@muminbook/core';
import { afterEach, expect, it, vi } from 'vitest';
import { createSuhufPerformanceReader } from '../services/suhuf-performance.service.js';

const run = {
  runId: '123',
  attempt: 1,
  commit: 'a'.repeat(40),
  measuredAt: '2026-12-17T04:23:00.000Z',
  status: 'passed',
  phases: [1, 2, 4].map((concurrentReaders) => ({
    concurrentReaders,
    metrics: suhufPerformanceOperations.map((operation) => ({
      operation,
      requests: 8,
      failed: 0,
      throttled: 0,
      p50Ms: 10,
      p95Ms: 20,
    })),
  })),
};

afterEach(() => vi.restoreAllMocks());

it('shares an in-flight request, returns only report fields, and uses the cached history on outage', async () => {
  const clock = vi.spyOn(Date, 'now').mockReturnValue(0);
  const fetchHistory = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        version: 1,
        runs: [
          { ...run, extra: 'excluded' },
          { ...run, runId: '122', measuredAt: '2026-12-10T04:23:00.000Z' },
        ].reverse(),
      })
    )
    .mockRejectedValueOnce(new Error('GitHub unavailable'));
  const read = createSuhufPerformanceReader(fetchHistory);
  const [first, second] = await Promise.all([read(), read()]);
  expect(first).toEqual(second);
  expect(first.runs).toHaveLength(2);
  expect(first.runs[0]).toEqual(run);
  expect(first.sourceUnavailable).toBe(false);
  expect(await read()).toEqual(first);
  expect(fetchHistory).toHaveBeenCalledTimes(1);

  clock.mockReturnValue(5 * 60_000 + 1);
  expect(await read()).toEqual({ ...first, sourceUnavailable: true });
});

it('returns an empty history before the first publish', async () => {
  const read = createSuhufPerformanceReader(
    vi.fn().mockResolvedValue(new Response(null, { status: 404 }))
  );
  expect(await read()).toEqual({
    version: 1,
    runs: [],
    sourceUnavailable: false,
  });
});

it.each([
  [
    'an invalid report',
    () =>
      Response.json({ version: 1, runs: [{ ...run, runId: '../../wrong' }] }),
  ],
  ['an oversized report', () => new Response('x'.repeat(130 * 1024))],
  ['an upstream error', () => new Response(null, { status: 500 })],
])(
  'returns an unavailable error for %s when there is no cached history',
  async (_label, makeResponse) => {
    const read = createSuhufPerformanceReader(
      vi.fn().mockResolvedValue(makeResponse())
    );
    await expect(read()).rejects.toMatchObject({ statusCode: 503 });
  }
);
