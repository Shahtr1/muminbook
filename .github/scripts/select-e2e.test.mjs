import assert from 'node:assert/strict';
import { test } from 'node:test';
import { previewJobs, selectSuites } from './select-e2e.mjs';

test('keeps PR smoke without running functional E2E on docs-only pushes', () => {
  const paths = ['README.md', 'docs/TESTING.md'];
  assert.deepEqual(selectSuites(paths, true).fast, ['smoke']);
  assert.deepEqual(selectSuites(paths, false).fast, []);
  assert.equal(selectSuites(paths, true).full, false);
  assert.ok(Object.values(previewJobs(paths)).every((job) => !job));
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
    'packages/explorer/server/routes/files.route.ts',
    'packages/platform/web/src/reading/Reader.tsx',
    'packages/backend/src/features/reading/routes/reading.route.ts',
  ]) {
    assert.equal(selectSuites([path], true).full, true, path);
  }
});

test('includes Sada in the frontend and Android preview', () => {
  assert.deepEqual(previewJobs(['packages/sada/src/playback.ts']), {
    'Backend Tests and Build': false,
    'Frontend Tests and Build': true,
    'Frontend Visual Regression': true,
    'Mobile Android': true,
  });
});

test('combines job requirements from backend, visual and native changes', () => {
  assert.deepEqual(
    previewJobs(['packages/backend/src/features/auth/emailTemplates.ts']),
    {
      'Backend Tests and Build': true,
      'Frontend Tests and Build': false,
      'Frontend Visual Regression': true,
      'Mobile Android': false,
    }
  );
  assert.deepEqual(
    previewJobs([
      'packages/backend/src/features/books/seed/booksCatalog.ts',
      'e2e/visual/quran-reader.spec.ts',
      'packages/frontend/android/app/build.gradle',
    ]),
    {
      'Backend Tests and Build': true,
      'Frontend Tests and Build': false,
      'Frontend Visual Regression': true,
      'Mobile Android': true,
    }
  );
});

test('previews all jobs for shared configuration or unknown paths', () => {
  for (const path of [
    'packages/platform/core/src/quran.ts',
    'packages/suhuf/server/package.json',
    'package-lock.json',
    '.github/workflows/ci.yml',
    '.github/workflows/quran-import.yml',
    'docs/new-check.mjs',
  ]) {
    assert.ok(
      Object.values(previewJobs(['README.md', path])).every(Boolean),
      path
    );
  }
  assert.ok(Object.values(previewJobs(undefined)).every(Boolean));
});
