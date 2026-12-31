import {
  sadaPerformanceOperations,
  sadaPerformanceProfiles,
  suhufPlaybackPerformanceOperations,
} from '@muminbook/core';
import { z } from 'zod';

const duration = z.number().int().min(0).max(240_000);
function createPlaybackHistorySchema(labels: Readonly<Record<string, string>>) {
  const operations = Object.keys(labels);
  const profile = z
    .object({
      name: z.enum(sadaPerformanceProfiles),
      metrics: z
        .array(
          z
            .object({
              operation: z.enum(operations),
              medianMs: duration,
              maxMs: duration,
              samples: z.number().int().min(1).max(5),
            })
            .refine(({ medianMs, maxMs }) => medianMs <= maxMs)
        )
        .max(operations.length),
    })
    .refine(
      ({ metrics }) =>
        new Set(metrics.map(({ operation }) => operation)).size ===
        metrics.length
    );

  const run = z
    .object({
      runId: z.string().regex(/^\d{1,20}$/),
      attempt: z.number().int().positive(),
      commit: z.string().regex(/^[a-f0-9]{40}$/),
      measuredAt: z.iso.datetime(),
      status: z.enum(['passed', 'failed']),
      profiles: z.array(profile).max(sadaPerformanceProfiles.length),
    })
    .refine(
      ({ status, profiles }) =>
        new Set(profiles.map(({ name }) => name)).size === profiles.length &&
        (status === 'failed' ||
          (profiles.length === sadaPerformanceProfiles.length &&
            profiles.every(
              ({ metrics }) => metrics.length === operations.length
            )))
    );

  return z.object({
    version: z.literal(1),
    runs: z.array(run).max(16),
  });
}

export const sadaPerformanceHistorySchema = createPlaybackHistorySchema(
  sadaPerformanceOperations
);
export const suhufPlaybackPerformanceHistorySchema =
  createPlaybackHistorySchema(suhufPlaybackPerformanceOperations);
