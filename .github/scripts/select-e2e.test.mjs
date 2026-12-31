import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { selectJobs, selectSuites } from './select-e2e.mjs';

test('keeps PR smoke without running functional E2E on docs-only pushes', () => {
  const paths = ['README.md', 'docs/TESTING.md'];
  assert.deepEqual(selectSuites(paths, true).fast, ['smoke']);
  assert.deepEqual(selectSuites(paths, false).fast, []);
  assert.equal(selectSuites(paths, true).full, false);
  assert.ok(Object.values(selectJobs(paths)).every((job) => !job));
});

test('limits functional E2E to smoke and Explorer for isolated Explorer tests', () => {
  const selection = selectSuites(
    ['e2e/explorer/actions/explorer-actions.ts'],
    true
  );
  assert.equal(selection.full, false);
  assert.deepEqual(selection.fast, ['smoke', 'explorer']);
});

test('runs all functional E2E for dependencies shared with Reading and Suhuf', () => {
  for (const path of [
    'packages/explorer/src/Explorer.tsx',
    'packages/explorer/server/src/routes/resource.route.ts',
    'packages/platform/web/src/reading/Reader.tsx',
    'packages/backend/src/features/reading/routes/reading.route.ts',
  ]) {
    assert.equal(selectSuites([path], true).full, true, path);
  }
});

test('includes Sada in the frontend and Android selection', () => {
  assert.deepEqual(selectJobs(['packages/sada/src/playback.ts']), {
    core: false,
    backend: false,
    frontend: true,
    visual: true,
    android: true,
  });
});

test('combines job requirements from backend, visual and native changes', () => {
  assert.deepEqual(
    selectJobs(['packages/backend/src/features/auth/emailTemplates.ts']),
    {
      core: false,
      backend: true,
      frontend: false,
      visual: true,
      android: false,
    }
  );
  assert.deepEqual(
    selectJobs([
      'packages/backend/src/features/books/seed/booksCatalog.ts',
      'e2e/visual/quran-reader.spec.ts',
      'packages/frontend/android/app/build.gradle',
    ]),
    {
      core: false,
      backend: true,
      frontend: false,
      visual: true,
      android: true,
    }
  );
});

test('selects all jobs for shared configuration or unknown paths', () => {
  for (const path of [
    'packages/platform/core/src/quran.ts',
    'packages/suhuf/server/package.json',
    'package-lock.json',
    '.github/workflows/ci.yml',
    '.github/workflows/quran-import.yml',
    'docs/new-check.mjs',
    'packages/frontend/android/example/package.json',
  ]) {
    assert.ok(
      Object.values(selectJobs(['README.md', path])).every(Boolean),
      path
    );
    assert.equal(selectSuites(['README.md', path], true).full, true, path);
  }
  assert.ok(Object.values(selectJobs(undefined)).every(Boolean));
});

test('preserves Android validation for native changes and shared manifests', () => {
  for (const path of [
    'packages/frontend/android/app/build.gradle',
    'packages/frontend/ios/App/App/Info.plist',
    'packages/backend/package.json',
    'packages/platform/core/src/quran.ts',
  ]) {
    assert.equal(selectJobs([path]).android, true, path);
  }
  assert.equal(selectJobs(['docs/TESTING.md']).android, false);
});

test('isolates visual and native changes while retaining PR smoke', () => {
  for (const [path, visual, android] of [
    ['e2e/visual/quran-reader.spec.ts', true, false],
    ['packages/frontend/android/app/build.gradle', false, true],
    ['e2e/explorer/lifecycle/file-lifecycle.spec.ts', false, false],
  ]) {
    assert.deepEqual(selectJobs([path]), {
      core: false,
      backend: false,
      frontend: false,
      visual,
      android,
    });
    assert.ok(selectSuites([path], true).fast.includes('smoke'));
  }
});

test('unions frontend and backend requirements across a mixed change', () => {
  const paths = [
    'packages/platform/web/src/reading/Reader.tsx',
    'packages/suhuf/server/src/routes/suhuf.route.ts',
  ];
  assert.deepEqual(selectJobs(paths), {
    core: false,
    backend: true,
    frontend: true,
    visual: true,
    android: true,
  });
  assert.equal(selectSuites(paths, true).full, true);
});

test('uses the whole Git comparison, includes renamed source paths, and fails safe', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'muminbook-ci-selection-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=CI Tests',
        '-c',
        'user.email=ci-tests@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    ).trim();

  git('init', '--quiet');
  mkdirSync(join(directory, 'packages/sada/src'), { recursive: true });
  writeFileSync(
    join(directory, 'packages/sada/src/catalog.ts'),
    'export {};\n'
  );
  git('add', '.');
  git('commit', '-m', 'Base');
  const base = git('rev-parse', 'HEAD');
  git('mv', 'packages/sada/src/catalog.ts', 'catalog.md');
  git('commit', '-m', 'Rename browser source');
  const renamed = git('rev-parse', 'HEAD');
  writeFileSync(join(directory, 'README.md'), 'Documentation\n');
  git('add', 'README.md');
  git('commit', '-m', 'Update documentation');

  const output = join(directory, 'github-output');
  const summary = join(directory, 'github-summary');
  const select = (baseSha, eventName = 'pull_request', refName = '') => {
    writeFileSync(output, '');
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL('./select-e2e.mjs', import.meta.url))],
      {
        cwd: directory,
        env: {
          ...process.env,
          BASE_SHA: baseSha,
          GITHUB_EVENT_NAME: eventName,
          GITHUB_REF_NAME: refName,
          GITHUB_OUTPUT: output,
          GITHUB_STEP_SUMMARY: summary,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    return readFileSync(output, 'utf8');
  };
  const full =
    'full=true\nfast=[]\ncore=true\nbackend=true\nfrontend=true\nvisual=true\nandroid=true\n';
  assert.equal(
    select(base),
    'full=true\nfast=[]\ncore=false\nbackend=false\nfrontend=true\nvisual=true\nandroid=true\n'
  );
  assert.equal(
    select(renamed),
    'full=false\nfast=["smoke"]\ncore=false\nbackend=false\nfrontend=false\nvisual=false\nandroid=false\n'
  );
  assert.equal(select('0'.repeat(40)), full);
  assert.equal(select(renamed, 'push', 'develop'), full);
  assert.equal(select(renamed, 'workflow_dispatch'), full);
});
