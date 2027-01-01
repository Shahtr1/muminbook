import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const operations: Record<string, string> = {
  'first.routeMs': 'First visit · route changes',
  'first.treeReadyMs': 'First visit · tree and search visible',
  'first.zoomSettledMs': 'First visit · opening zoom settles',
  'first.slowestFrameMs': 'First visit · longest gap between frames',
  'first.framesOver50Ms': 'First visit · frames over 50 ms',
  'repeat.routeMs': 'Repeat visit · route changes',
  'repeat.treeReadyMs': 'Repeat visit · tree and search visible',
  'repeat.zoomSettledMs': 'Repeat visit · opening zoom settles',
  'repeat.slowestFrameMs': 'Repeat visit · longest gap between frames',
  'repeat.framesOver50Ms': 'Repeat visit · frames over 50 ms',
  'reference.Legend': 'Open the lineage legend',
  'reference.Prophets': 'Open the prophet index',
  'reference.Other names': 'Open the other names index',
  'reference.Surahs': 'Open the surah index',
  'reference.otherNamesSearch': 'Find Maryam in the other names index',
  'reference.otherNamesDetails': 'Open Maryam’s source references',
  'reference.surahSearch': 'Find Surah 114 by number',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fitView: 'Fit entire tree',
  search: 'Show search results',
  searchJump: 'Zoom to search result',
  lock: 'Lock node dragging',
  unlock: 'Unlock node dragging',
  dragPerson: 'Drag a person with an existing connection',
  pan: 'Pan the canvas',
};

type Report = {
  version: 1;
  workflow: string;
  revision: string;
  completed: boolean;
  profile: { name: string; cpuRate: number };
  fixture: { members: number; latencyMs: number; iterations: number };
  timings: Record<
    string,
    { medianMs: number; maxMs: number; samplesMs: number[] }
  >;
};

const directory = process.argv[2] ?? 'test-results/performance';
const revision = process.env.BENCHMARK_COMMIT;
const folders = await readdir(directory, { withFileTypes: true }).catch(
  (error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
);
const entries = await Promise.all(
  folders
    .filter((entry) => entry.isDirectory())
    .map(async ({ name }) => {
      const text = await readFile(
        join(directory, name, 'report.json'),
        'utf8'
      ).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      });
      return text ? (JSON.parse(text) as Report) : undefined;
    })
);
const reports = entries.filter(
  (report): report is Report =>
    report?.version === 1 &&
    report.workflow === 'family-tree' &&
    report.revision === revision
);
const completed = ['desktop', 'mobile'].every((name) =>
  reports.some(
    (report) =>
      report.profile.name === name &&
      report.completed &&
      Object.keys(operations).every(
        (key) =>
          report.timings[key]?.samplesMs.length === report.fixture.iterations
      )
  )
);
const rows = reports.flatMap(({ profile, timings }) =>
  Object.entries(operations).flatMap(([key, label]) => {
    const values = timings[key];
    return values
      ? [
          `| ${profile.name} (${profile.cpuRate}× CPU) | ${label} | ${key.endsWith('framesOver50Ms') ? 'frames' : 'ms'} | ${values.medianMs} | ${values.maxMs} | ${values.samplesMs.length} |`,
        ]
      : [];
  })
);
await writeFile(
  'test-results/family-tree-frontend-summary.json',
  JSON.stringify({ version: 1, revision, completed, reports }, null, 2)
);
await appendFile(
  process.env.GITHUB_STEP_SUMMARY!,
  [
    '## Family Tree frontend benchmark',
    '',
    `Tested commit ${revision} · ${completed ? 'passed' : 'incomplete'}`,
    '',
    '| Browser profile | Operation | Unit | Median | Max | Samples |',
    '| --- | --- | --- | ---: | ---: | ---: |',
    ...rows,
    '',
  ].join('\n')
);
