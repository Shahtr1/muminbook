import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isAllowedPackageImport,
  workspaceDependencyViolations,
} from './workspace-boundaries.mjs';

test('hosts compose apps through public exports', () => {
  assert.equal(
    isAllowedPackageImport('frontend/src', '@muminbook/admin/studio'),
    true
  );
  assert.equal(
    isAllowedPackageImport('frontend/src', '@muminbook/suhuf/studio'),
    true
  );
  assert.equal(
    isAllowedPackageImport('backend/src', '@muminbook/admin-server'),
    true
  );
  assert.equal(
    isAllowedPackageImport(
      'frontend/src',
      '@muminbook/admin/src/ui-studio/UiStudio'
    ),
    false
  );
});

test('apps and platform packages cannot import sibling apps or hosts', () => {
  for (const source of [
    'admin/src',
    'explorer/src',
    'player/src',
    'suhuf/src',
    'platform/web/src',
  ]) {
    for (const app of ['admin', 'explorer', 'player', 'suhuf', 'frontend']) {
      assert.equal(isAllowedPackageImport(source, `@muminbook/${app}`), false);
    }
  }
  for (const source of [
    'admin/server',
    'explorer/server',
    'suhuf/server',
    'platform/server/src',
  ]) {
    for (const app of [
      'admin-server',
      'explorer-server',
      'suhuf-server',
      'backend',
    ]) {
      assert.equal(isAllowedPackageImport(source, `@muminbook/${app}`), false);
    }
  }
  assert.equal(
    isAllowedPackageImport('admin/src', '@muminbook/web/transport'),
    true
  );
  assert.equal(
    isAllowedPackageImport('admin/server', '@muminbook/server/requestOwner'),
    true
  );
  assert.equal(
    isAllowedPackageImport(
      'admin/server',
      '@muminbook/server/src/requestOwner'
    ),
    false
  );
});

test('workspace manifests only declare allowed dependency directions', () => {
  assert.deepEqual(workspaceDependencyViolations(), []);
});
