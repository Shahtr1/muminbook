import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const explorerTests = /^e2e\/explorer\//;
const docs = /^(?:docs\/.*|[^/]+)\.md$/;
const visualTests = /^(?:e2e\/visual\/|playwright\.visual\.config\.ts$)/;
const androidNative =
  /^(?:packages\/frontend\/android\/|\.github\/workflows\/(?:android-release|mobile-android)\.yml$)/;
const iosNative = /^packages\/frontend\/ios\//;
const unrelatedPaths = [docs, visualTests, androidNative, iosNative];

export function selectSuites(paths, isPullRequest) {
  const smoke = isPullRequest ? ['smoke'] : [];

  const shared = paths.find(
    (path) =>
      !explorerTests.test(path) &&
      !unrelatedPaths.some((pattern) => pattern.test(path))
  );
  if (shared) {
    return {
      full: true,
      fast: [],
      reason: `Change outside isolated test and non-web paths: ${JSON.stringify(shared)}`,
    };
  }

  const explorer = paths.find((path) => explorerTests.test(path));
  if (explorer) {
    return {
      full: false,
      fast: ['smoke', 'explorer'],
      reason: `Explorer tests changed: ${JSON.stringify(explorer)}`,
    };
  }

  return {
    full: false,
    fast: smoke,
    reason: 'No functional E2E paths changed',
  };
}

const backend =
  /^packages\/(?:backend\/src|platform\/server\/src|(?:admin|explorer|suhuf)\/server)\//;
const browser =
  /^packages\/(?:frontend\/(?:src|public)|(?:admin|explorer|suhuf|sada)\/src|platform\/web\/src)\//;
const core = /^packages\/platform\/core\//;
const jobRules = {
  'Shared Core Tests': [core],
  'Backend Tests and Build': [backend, core],
  'Frontend Tests and Build': [browser, core],
  'Frontend Visual Regression': [browser, backend, core, visualTests],
  // Preserve Android checks for all frontend native changes while using the
  // same conservative fallback for shared configuration and unknown paths.
  'Mobile Android': [browser, core, androidNative, iosNative],
};
const knownPaths = [
  docs,
  core,
  backend,
  browser,
  visualTests,
  androidNative,
  iosNative,
  explorerTests,
];

// The Android workflow already uses path-based selection. The remaining
// job decisions are advisory until the broader rollout is enabled.
export function previewJobs(paths) {
  const broadImpact =
    !paths ||
    paths.some(
      (path) =>
        /(?:^|\/)package\.json$/.test(path) ||
        !knownPaths.some((pattern) => pattern.test(path))
    );
  return Object.fromEntries(
    Object.entries(jobRules).map(([job, rules]) => [
      job,
      broadImpact ||
        paths.some((path) => rules.some((rule) => rule.test(path))),
    ])
  );
}

function changedPaths(baseSha) {
  if (!/^[0-9a-f]{40}$/i.test(baseSha ?? '')) {
    throw new Error('Missing base');
  }
  // Disable rename detection so both the old and new paths are considered.
  return execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '-z', baseSha, 'HEAD', '--'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  )
    .split('\0')
    .filter(Boolean);
}

function run({
  BASE_SHA,
  GITHUB_EVENT_NAME,
  GITHUB_REF_NAME,
  GITHUB_OUTPUT,
  GITHUB_STEP_SUMMARY,
}) {
  const fullRun =
    GITHUB_EVENT_NAME === 'workflow_dispatch' ||
    (GITHUB_EVENT_NAME === 'push' &&
      ['main', 'develop'].includes(GITHUB_REF_NAME));
  let paths;
  let reason = 'Protected branch push or manual run';
  if (!fullRun) {
    try {
      paths = changedPaths(BASE_SHA);
    } catch {
      reason = 'Could not compare the base and tested commits';
    }
  }

  const suites = paths
    ? selectSuites(paths, GITHUB_EVENT_NAME === 'pull_request')
    : { full: true, fast: [], reason };
  const selected = suites.full ? 'full' : suites.fast.join(', ') || 'none';
  const e2e = `E2E suites selected: ${selected}. ${suites.reason}.`;
  const jobs = previewJobs(paths);
  const summary = [
    '### Proposed CI job selection',
    'Android uses this selection. The other job decisions are advisory.',
    '',
    ...Object.entries(jobs).map(
      ([job, needed]) => `- ${job}: would ${needed ? 'run' : 'skip'}`
    ),
    '',
  ].join('\n');
  console.log(e2e);
  console.log(summary);
  if (GITHUB_OUTPUT) {
    appendFileSync(
      GITHUB_OUTPUT,
      `full=${suites.full}\nfast=${JSON.stringify(suites.fast)}\nandroid=${jobs['Mobile Android']}\n`
    );
  }
  if (GITHUB_STEP_SUMMARY) {
    appendFileSync(GITHUB_STEP_SUMMARY, `${e2e}\n\n${summary}`);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  run(process.env);
}
