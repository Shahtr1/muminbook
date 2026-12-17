import assert from 'node:assert/strict';
import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  sadaPerformanceOperations,
  sadaPerformanceProfiles,
  type SadaPerformanceMetric,
  type SadaPerformanceOperation,
  type SadaPerformanceRun,
} from '@muminbook/core';

const directory = process.argv[2] ?? 'test-results/performance';
const folders = await readdir(directory, { withFileTypes: true }).catch(
  (error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
);
const summaries = await Promise.all(
  folders
    .filter((entry) => entry.isDirectory())
    .map(async ({ name }) => {
      const content = await readFile(
        join(directory, name, 'report.json'),
        'utf8'
      ).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      });
      return content ? JSON.parse(content) : undefined;
    })
);
const operations = Object.keys(
  sadaPerformanceOperations
) as SadaPerformanceOperation[];
const reports = summaries.filter(
  (report) => report?.version === 1 && report.workflow === 'sada-playback'
);
const profiles = sadaPerformanceProfiles.flatMap((name) => {
  const report = reports.find(({ profile }) => profile.name === name);
  if (!report) return [];
  const metrics: SadaPerformanceMetric[] = operations.flatMap((operation) => {
    const timing = report.timings[operation];
    if (!timing) return [];
    const { medianMs, maxMs, samplesMs } = timing;
    return [{ operation, medianMs, maxMs, samples: samplesMs.length }];
  });
  return [{ name, metrics }];
});

const runId = process.env.GITHUB_RUN_ID ?? '';
const attempt = Number(process.env.GITHUB_RUN_ATTEMPT);
const commit = process.env.BENCHMARK_COMMIT ?? '';
assert.match(runId, /^[0-9]{1,20}$/);
assert.match(commit, /^[a-f0-9]{40}$/);
assert(Number.isSafeInteger(attempt) && attempt > 0);

const summary: SadaPerformanceRun = {
  runId,
  attempt,
  commit,
  measuredAt: new Date().toISOString(),
  status:
    profiles.length === sadaPerformanceProfiles.length &&
    reports.length === sadaPerformanceProfiles.length &&
    reports.every((report) => report.completed === true) &&
    profiles.every(({ metrics }) => metrics.length === operations.length)
      ? 'passed'
      : 'failed',
  profiles,
};
await writeFile(
  'test-results/sada-ci-summary.json',
  JSON.stringify(summary, null, 2)
);
const rows = profiles.flatMap(({ name, metrics }) =>
  metrics.map(
    ({ operation, medianMs, maxMs, samples }) =>
      `| ${name} | ${sadaPerformanceOperations[operation]} | ${medianMs} | ${maxMs} | ${samples} |`
  )
);
await appendFile(
  process.env.GITHUB_STEP_SUMMARY!,
  [
    '## Sada playback benchmark',
    '',
    'Tested commit ' + commit + ' · ' + summary.status,
    '',
    '| Browser profile | Operation | Median (ms) | Slowest (ms) | Samples |',
    '| --- | --- | ---: | ---: | ---: |',
    ...rows,
    '',
  ].join('\n')
);
