import {
  sadaPerformanceOperations,
  suhufPlaybackPerformanceOperations,
} from '@muminbook/core';
import { describe, expect, it } from 'vitest';
import {
  sadaPerformanceHistorySchema,
  suhufPlaybackPerformanceHistorySchema,
} from '../schemas/sada-performance.schema.js';

const metrics = Object.keys(sadaPerformanceOperations).map((operation) => ({
  operation,
  medianMs: 10,
  maxMs: 20,
  samples: 1,
}));
const desktop = { name: 'desktop', metrics };
const mobile = { name: 'mobile', metrics };
const run = {
  runId: '123',
  attempt: 1,
  commit: 'a'.repeat(40),
  measuredAt: '2026-12-17T04:43:00.000Z',
  status: 'passed',
  profiles: [desktop, mobile],
};
const parse = (entry: unknown) =>
  sadaPerformanceHistorySchema.safeParse({ version: 1, runs: [entry] });

describe('Sada performance history', () => {
  it('accepts completed runs and retains partial timings from failed runs', () => {
    expect(parse(run).success).toBe(true);
    expect(
      parse({
        ...run,
        status: 'failed',
        profiles: [{ ...mobile, metrics: metrics.slice(0, 1) }],
      }).success
    ).toBe(true);
  });

  it('rejects incomplete or contradictory benchmark timings', () => {
    expect(parse({ ...run, profiles: [desktop] }).success).toBe(false);
    expect(parse({ ...run, profiles: [desktop, desktop] }).success).toBe(false);
    expect(
      parse({
        ...run,
        profiles: [
          desktop,
          {
            ...mobile,
            metrics: [{ ...metrics[0], medianMs: 100 }, ...metrics.slice(1)],
          },
        ],
      }).success
    ).toBe(false);
  });
});

it('validates Suhuf playback separately from the Sada history', () => {
  const metrics = Object.keys(suhufPlaybackPerformanceOperations).map(
    (operation) => ({ operation, medianMs: 20, maxMs: 50, samples: 3 })
  );
  const profiles = [
    { name: 'desktop', metrics },
    { name: 'mobile', metrics },
  ];
  expect(
    suhufPlaybackPerformanceHistorySchema.safeParse({
      version: 1,
      runs: [{ ...run, profiles }],
    }).success
  ).toBe(true);
  expect(
    suhufPlaybackPerformanceHistorySchema.safeParse({ version: 1, runs: [run] })
      .success
  ).toBe(false);
});
