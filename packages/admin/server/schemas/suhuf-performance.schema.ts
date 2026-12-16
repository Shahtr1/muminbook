import { suhufPerformanceOperations } from '@muminbook/core';
import { z } from 'zod';

const count = z.number().int().min(0).max(600);
const duration = z.number().min(0).max(600_000).nullable();

const metric = z
  .object({
    operation: z.enum(suhufPerformanceOperations),
    requests: count,
    failed: count,
    throttled: count,
    p50Ms: duration,
    p95Ms: duration,
  })
  .refine(
    ({ requests, failed, throttled, p50Ms, p95Ms }) =>
      throttled <= failed &&
      failed <= requests &&
      (requests === failed
        ? p50Ms === null && p95Ms === null
        : p50Ms !== null && p95Ms !== null && p50Ms <= p95Ms)
  );

const phase = z
  .object({
    concurrentReaders: z.literal([1, 2, 4]),
    metrics: z.array(metric).length(suhufPerformanceOperations.length),
  })
  .refine(
    ({ metrics }) =>
      new Set(metrics.map(({ operation }) => operation)).size === metrics.length
  );

const run = z
  .object({
    runId: z.string().regex(/^\d{1,20}$/),
    attempt: z.number().int().positive(),
    commit: z.string().regex(/^[a-f0-9]{40}$/),
    measuredAt: z.iso.datetime(),
    status: z.enum(['passed', 'failed']),
    phases: z.array(phase).max(3),
  })
  .refine(
    ({ phases, status }) =>
      new Set(phases.map(({ concurrentReaders }) => concurrentReaders)).size ===
        phases.length &&
      (status === 'failed' ||
        (phases.length === 3 &&
          phases.every(({ metrics }) =>
            metrics.every(
              ({ requests, failed }) => requests > 0 && failed === 0
            )
          )))
  );

export const suhufPerformanceHistorySchema = z.object({
  version: z.literal(1),
  runs: z.array(run).max(16),
});
