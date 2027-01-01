import type { Page } from '@playwright/test';

export function sampleThroughPaint(
  page: Page,
  timings: Record<string, number[]>
) {
  return async function sample(
    operation: string,
    action: () => Promise<unknown>,
    check: () => Promise<unknown>
  ) {
    // Keep the runner and assertion cadence in every sample.
    const start = await page.evaluate(() => performance.now());
    await action();
    await check();
    const end = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(performance.now()))
          );
        })
    );
    (timings[operation] ??= []).push(Math.round(end - start));
  };
}

export function summarizeTimings(timings: Record<string, number[]>) {
  return Object.fromEntries(
    Object.entries(timings).map(([operation, samplesMs]) => {
      const sorted = [...samplesMs].sort((a, b) => a - b);
      return [
        operation,
        {
          medianMs: sorted[Math.floor(sorted.length / 2)],
          maxMs: sorted.at(-1),
          samplesMs,
        },
      ];
    })
  );
}
