import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const explorerPaths =
  /^(e2e\/explorer\/|packages\/(frontend|backend)\/src\/features\/(explorer|reading|suhuf)\/|packages\/frontend\/public\/images\/book-covers\/)/;
const unrelatedPaths =
  /^(docs\/|[^/]+\.md$|e2e\/visual\/|playwright\.visual\.config\.ts$|packages\/frontend\/(android|ios)\/|\.github\/workflows\/(android-release|mobile-android)\.yml$)/;

function selectSuites({ BASE_SHA, GITHUB_EVENT_NAME, GITHUB_REF_NAME }) {
  const isPullRequest = GITHUB_EVENT_NAME === 'pull_request';
  const smoke = isPullRequest ? ['smoke'] : [];

  if (
    GITHUB_EVENT_NAME === 'workflow_dispatch' ||
    (GITHUB_EVENT_NAME === 'push' &&
      ['main', 'develop'].includes(GITHUB_REF_NAME))
  ) {
    return {
      full: true,
      fast: [],
      reason: 'Protected branch push or manual run',
    };
  }

  // Disable rename detection so both the old and new paths are considered.
  let paths;
  try {
    if (!/^[0-9a-f]{40}$/i.test(BASE_SHA ?? ''))
      throw new Error('Missing base');
    paths = execFileSync(
      'git',
      ['diff', '--name-only', '--no-renames', '-z', BASE_SHA, 'HEAD', '--'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    )
      .split('\0')
      .filter(Boolean);
  } catch {
    return {
      full: true,
      fast: [],
      reason: 'Could not compare the base and tested commits',
    };
  }

  const shared = paths.find(
    (path) => !explorerPaths.test(path) && !unrelatedPaths.test(path)
  );
  if (shared) {
    return {
      full: true,
      fast: [],
      reason: `Change outside Explorer-specific paths: ${JSON.stringify(shared)}`,
    };
  }

  const explorer = paths.find((path) => explorerPaths.test(path));
  if (explorer) {
    return {
      full: false,
      fast: ['smoke', 'explorer'],
      reason: `Explorer dependency changed: ${JSON.stringify(explorer)}`,
    };
  }

  return {
    full: false,
    fast: smoke,
    reason: 'No functional E2E paths changed',
  };
}

const { full, fast, reason } = selectSuites(process.env);
const selected = full ? 'full' : fast.join(', ') || 'none';
console.log(`E2E suites selected: ${selected}. ${reason}.`);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `full=${full}\nfast=${JSON.stringify(fast)}\n`
  );
}
