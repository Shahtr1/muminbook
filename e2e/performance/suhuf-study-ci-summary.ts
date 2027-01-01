import assert from 'node:assert/strict';
import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { booksCatalog } from '../../packages/backend/src/features/books/seed/booksCatalog';

const mode = process.argv[2];
assert(mode === 'frontend' || mode === 'backend');
const commit = process.env.BENCHMARK_COMMIT ?? '';
assert.match(commit, /^[a-f0-9]{40}$/);
const output = `test-results/suhuf-study-${mode}-summary.json`;
const frontendOperations = [
  'workspaceOpen',
  'paneResize',
  'fileTreeOpen',
  'fileTreeSearch',
  'bookJump',
  'bookPage',
  'documentSearch',
  'documentSave',
  'citationFollow',
  'historyOpen',
  'historyReplay',
  'bookComparison',
  'connectionSourceSwitch',
  'connectionsLookup',
  'connectionsOpen',
  'connectionMatch',
  'annotationSearch',
  'annotationEdit',
  'annotationJump',
  'commentCompose',
  'commentFeedback',
  'annotationSave',
  'highlightFeedback',
  'highlightSave',
  'highlightDelete',
  'fileSearch',
  'citationInsert',
  'quotationInsert',
  'referenceRepair',
];
const backendOperations = [
  'translation-page',
  'tafsir-page',
  'file-search',
  'document-open',
  'citation-lookup',
  'document-backlinks',
  'document-save',
  'replacement-lookup',
  'reference-repair',
  'annotation-page',
  'annotation-next',
  'annotation-create',
  'annotation-edit',
  'annotation-delete',
  'history-save',
  'history-readback',
  'file-copy',
  'file-rename',
  'file-move',
  'file-trash',
  'file-restore',
  'file-delete',
];
type BrowserTiming = { medianMs: number; maxMs: number; samplesMs: number[] };
type BrowserReport = {
  version: number;
  workflow: string;
  revision: string;
  profile: { name: string; cpuRate: number; width: number; height: number };
  browser: string;
  completed: boolean;
  fixture: Record<string, number>;
  timings: Record<string, BrowserTiming>;
  bookRequests: number;
  annotationRequests: number;
};
type TabScaleReport = {
  version: number;
  workflow: 'suhuf-tab-scale';
  revision: string;
  tabCount: number;
  browser: string;
  completed: boolean;
  timings: Record<string, number>;
};
type CatalogReport = Omit<
  BrowserReport,
  'bookRequests' | 'annotationRequests'
> & {
  workflow: 'suhuf-catalog';
  requests: Record<string, number>;
};
type ApiSample = {
  operation: string;
  milliseconds: number;
  status: number;
  expectedStatus: number;
};
type ApiReport = {
  version: number;
  workflow: string;
  iterations: number;
  fixture: Record<string, number>;
  phases: {
    concurrentReaders: number;
    completed: boolean;
    eventLoopP95Ms: number;
    samples: ApiSample[];
  }[];
};

async function readReport<Report>(path: string): Promise<Report | undefined> {
  const content = await readFile(path, 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    }
  );
  return content ? JSON.parse(content) : undefined;
}

function hasOperations(metrics: Record<string, unknown>, operations: string[]) {
  return (
    Object.keys(metrics).length === operations.length &&
    operations.every((operation) => Object.hasOwn(metrics, operation))
  );
}

let complete = false;
let groups: unknown[] = [];
let rows: string[] = [];
let fixture: unknown;
let headers: string[];
let tabScale: TabScaleReport[] | undefined;
let catalogReports: CatalogReport[] | undefined;
if (mode === 'frontend') {
  const directory = process.argv[3] ?? 'test-results/performance';
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return [];
    }
  );
  const reports = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(({ name }) =>
        readReport<BrowserReport | TabScaleReport | CatalogReport>(
          join(directory, name, 'report.json')
        )
      )
  );
  const studyReports = reports.filter(
    (report): report is BrowserReport => report?.workflow === 'suhuf-study'
  );
  tabScale = reports.filter(
    (report): report is TabScaleReport => report?.workflow === 'suhuf-tab-scale'
  );
  catalogReports = reports.filter(
    (report): report is CatalogReport => report?.workflow === 'suhuf-catalog'
  );
  const catalogOperations = [
    'libraryOpen',
    'librarySearch',
    'librarySearchDismiss',
    ...booksCatalog.map(({ uuid }) => `bookOpen.${uuid}`),
    'hadithListOpen',
    'hadithListPage',
    'hadithSearch',
    'hadithResultOpen',
    'hadithLanguageSwitch',
  ];
  const catalogPassed =
    catalogReports.length === 2 &&
    ['desktop', 'mobile'].every((name) =>
      catalogReports!.some(
        (report) =>
          report.version === 1 &&
          report.profile.name === name &&
          report.revision === commit &&
          report.completed &&
          hasOperations(report.timings, catalogOperations) &&
          Object.entries(report.timings).every(
            ([operation, { samplesMs }]) =>
              samplesMs.length ===
                (operation === 'librarySearch' ? booksCatalog.length : 1) &&
              samplesMs.every(Number.isFinite)
          )
      )
    );
  const scaleOperations = [
    'workspaceOpen',
    'bookTabSwitch',
    'connectionFileOpen',
    'workspaceFileOpen',
    'workspaceLimitFeedback',
    'fileLinkPickerOpen',
    'fileLinkSave',
  ];
  const scalePassed =
    tabScale.length === 3 &&
    [5, 15, 30].every((count) =>
      tabScale!.some(
        (report) =>
          report.version === 1 &&
          report.revision === commit &&
          report.tabCount === count &&
          report.completed &&
          hasOperations(
            report.timings,
            count === 5
              ? [...scaleOperations, 'fileLinkFollow']
              : scaleOperations
          ) &&
          Object.values(report.timings).every(Number.isFinite)
      )
    );
  complete =
    scalePassed &&
    catalogPassed &&
    studyReports.length === 2 &&
    ['desktop', 'mobile'].every((name) =>
      studyReports.some(
        (report) =>
          report.version === 1 &&
          report.profile.name === name &&
          report.revision === commit &&
          report.completed &&
          hasOperations(report.timings, frontendOperations) &&
          Object.values(report.timings).every(
            (timing) =>
              timing.samplesMs.length > 0 &&
              timing.samplesMs.every(Number.isFinite)
          )
      )
    );
  fixture = studyReports[0]?.fixture;
  groups = studyReports.map(
    ({
      profile,
      browser,
      timings,
      completed,
      bookRequests,
      annotationRequests,
    }) => ({
      profile,
      browser,
      completed,
      timings,
      bookRequests,
      annotationRequests,
    })
  );
  rows = studyReports.flatMap(({ profile, timings }) =>
    Object.entries(timings).map(
      ([operation, { medianMs, maxMs, samplesMs }]) => {
        return `| ${profile.name} | ${operation} | ${medianMs} | ${maxMs} | ${samplesMs.length} |`;
      }
    )
  );
  headers = [
    '| Browser profile | Operation | Median (ms) | Slowest (ms) | Samples |',
    '| --- | --- | ---: | ---: | ---: |',
  ];
} else {
  const report = await readReport<ApiReport>(
    'test-results/backend-suhuf-study/report.json'
  );
  const phases = report?.phases ?? [];
  fixture = report?.fixture;
  const summaries = phases.map((phase) => {
    const metrics = Object.fromEntries(
      backendOperations.map((operation) => {
        const matches = phase.samples.filter(
          (sample) => sample.operation === operation
        );
        const times = matches
          .filter(({ status, expectedStatus }) => status === expectedStatus)
          .map(({ milliseconds }) => milliseconds)
          .sort((a, b) => a - b);
        const percentile = (ratio: number) =>
          times.length
            ? Math.round(times[Math.ceil(times.length * ratio) - 1] * 10) / 10
            : null;
        return [
          operation,
          {
            requests: matches.length,
            failed: matches.length - times.length,
            throttled: matches.filter(({ status }) => status === 429).length,
            p50Ms: percentile(0.5),
            p95Ms: percentile(0.95),
          },
        ];
      })
    );
    return {
      concurrentReaders: phase.concurrentReaders,
      completed: phase.completed,
      eventLoopP95Ms: phase.eventLoopP95Ms,
      metrics,
    };
  });
  complete =
    report?.version === 1 &&
    report.workflow === 'suhuf-study-api' &&
    summaries.length === 3 &&
    [1, 2, 4].every((readers) =>
      summaries.some(
        (phase) =>
          phase.concurrentReaders === readers &&
          phase.completed &&
          Object.values(phase.metrics).every(
            (metric) =>
              metric.requests > 0 &&
              metric.requests === readers * report.iterations &&
              metric.failed === 0
          )
      )
    );
  groups = summaries;
  rows = summaries.flatMap(({ concurrentReaders, metrics }) =>
    Object.entries(metrics).map(([operation, metric]) => {
      return `| ${concurrentReaders} | ${operation} | ${metric.p50Ms ?? '—'} | ${metric.p95Ms ?? '—'} | ${metric.requests} | ${metric.failed} | ${metric.throttled} |`;
    })
  );
  headers = [
    '| Readers | Operation | Median (ms) | p95 (ms) | Requests | Failures | HTTP 429 |',
    '| ---: | --- | ---: | ---: | ---: | ---: | ---: |',
  ];
}

const passed =
  complete &&
  (mode === 'frontend' || process.env.BENCHMARK_OUTCOME === 'success');
await writeFile(
  output,
  JSON.stringify(
    {
      version: 1,
      workflow: `suhuf-study-${mode}`,
      commit,
      status: passed ? 'passed' : 'failed',
      fixture,
      groups,
      ...(tabScale && { tabScale }),
      ...(catalogReports && { catalogReports }),
    },
    null,
    2
  )
);
await appendFile(
  process.env.GITHUB_STEP_SUMMARY!,
  [
    `## Suhuf study ${mode} benchmark`,
    '',
    `Tested commit ${commit} · ${passed ? 'passed' : 'failed'}`,
    '',
    ...headers,
    ...rows,
    '',
    ...(catalogReports?.length
      ? [
          '### Suhuf Library and hadith browsing',
          '',
          ...headers,
          ...catalogReports.flatMap(({ profile, timings }) =>
            Object.entries(timings).map(
              ([operation, { medianMs, maxMs, samplesMs }]) =>
                `| ${profile.name} | ${operation} | ${medianMs} | ${maxMs} | ${samplesMs.length} |`
            )
          ),
          '',
        ]
      : []),
    ...(tabScale
      ? [
          '### Suhuf tab scaling on desktop',
          '',
          '| Tabs per area | Operation | Elapsed (ms) |',
          '| ---: | --- | ---: |',
          ...tabScale
            .sort((a, b) => a.tabCount - b.tabCount)
            .flatMap(({ tabCount, timings }) =>
              Object.entries(timings).map(
                ([operation, milliseconds]) =>
                  `| ${tabCount} | ${operation} | ${milliseconds} |`
              )
            ),
          '',
        ]
      : []),
  ].join('\n')
);
// The benchmark step itself fails on an assertion. Also fail if it reports
// success but the expected workload or profile was omitted from its report.
if (process.env.BENCHMARK_OUTCOME === 'success' && !passed)
  process.exitCode = 1;
