import assert from 'node:assert/strict';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import {
  suhufPerformanceOperations,
  type SuhufPerformanceRun,
} from '@muminbook/core';

interface BenchmarkPhase {
  concurrentReaders: number;
  completed: boolean;
  samples: { operation: string; milliseconds: number; status: number }[];
}

const source = 'test-results/backend-suhuf/report.json';
const content = await readFile(source, 'utf8').catch(
  (error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
  }
);
const report = content && JSON.parse(content);
if (report) {
  assert.equal(report.version, 1);
  assert.equal(report.workflow, 'suhuf-local-api');
}
const phases: BenchmarkPhase[] = report ? report.phases : [];
const runId = process.env.GITHUB_RUN_ID ?? '';
const attempt = Number(process.env.GITHUB_RUN_ATTEMPT);
const commit = process.env.BENCHMARK_COMMIT ?? '';
assert.match(runId, /^[0-9]{1,20}$/);
assert.match(commit, /^[a-f0-9]{40}$/);
assert(Number.isSafeInteger(attempt) && attempt > 0);

const summary: SuhufPerformanceRun = {
  runId,
  attempt,
  commit,
  measuredAt: new Date().toISOString(),
  status:
    process.env.BENCHMARK_OUTCOME === 'success' &&
    phases.length === 3 &&
    phases.every((phase) => phase.completed)
      ? 'passed'
      : 'failed',
  phases: phases.map(({ concurrentReaders, samples }) => ({
    concurrentReaders,
    metrics: suhufPerformanceOperations.map((operation) => {
      const matches = samples.filter(
        (sample) => sample.operation === operation
      );
      const times = matches
        .filter(({ status }) => status === 200)
        .map(({ milliseconds }) => milliseconds)
        .sort((a, b) => a - b);
      const percentile = (ratio: number) =>
        times.length
          ? Math.round(times[Math.ceil(times.length * ratio) - 1] * 10) / 10
          : null;
      return {
        operation,
        requests: matches.length,
        failed: matches.filter(({ status }) => status !== 200).length,
        throttled: matches.filter(({ status }) => status === 429).length,
        p50Ms: percentile(0.5),
        p95Ms: percentile(0.95),
      };
    }),
  })),
};

await writeFile(
  'test-results/suhuf-ci-summary.json',
  JSON.stringify(summary, null, 2)
);

const rows = summary.phases.flatMap(({ concurrentReaders, metrics }) =>
  metrics.map(
    ({ operation, p50Ms, p95Ms, requests, failed, throttled }) =>
      `| ${concurrentReaders} | ${operation} | ${p50Ms ?? '—'} | ${p95Ms ?? '—'} | ${requests} | ${failed} | ${throttled} |`
  )
);
await appendFile(
  process.env.GITHUB_STEP_SUMMARY!,
  [
    '## Suhuf API benchmark',
    '',
    `Tested commit \`${commit}\` · ${summary.status}`,
    '',
    'Synthetic readers with local MongoDB on the GitHub runner.',
    '',
    '| Readers | Operation | Median (ms) | p95 (ms) | Requests | Failures | HTTP 429 |',
    '| ---: | --- | ---: | ---: | ---: | ---: | ---: |',
    ...rows,
    '',
  ].join('\n')
);
