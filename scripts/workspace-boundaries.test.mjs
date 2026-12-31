import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isAllowedPackageImport,
  workspaceDependencyViolations,
  workspaceLayoutViolations,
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
    'sada/src',
    'suhuf/src',
    'platform/web/src',
  ]) {
    for (const app of ['admin', 'explorer', 'sada', 'suhuf', 'frontend']) {
      assert.equal(isAllowedPackageImport(source, `@muminbook/${app}`), false);
    }
  }
  for (const source of [
    'admin/server/src',
    'explorer/server/src',
    'suhuf/server/src',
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
  assert.equal(isAllowedPackageImport('sada/src', '@muminbook/core'), true);
  assert.equal(
    isAllowedPackageImport('sada/src', '@muminbook/core/src/nameSearch'),
    false
  );
  assert.equal(
    isAllowedPackageImport(
      'admin/server/src',
      '@muminbook/server/requestOwner'
    ),
    true
  );
  assert.equal(
    isAllowedPackageImport(
      'admin/server/src',
      '@muminbook/server/src/requestOwner'
    ),
    false
  );
});

test('workspace manifests only declare allowed dependency directions', () => {
  assert.deepEqual(workspaceDependencyViolations(), []);
});

test('every npm workspace follows the source, exports, and test layout', () => {
  assert.deepEqual(workspaceLayoutViolations(), []);
});

test('Suhuf shared dialog integration uses public browser exports', () => {
  for (const specifier of [
    '@muminbook/web/ui/modals/ModalContext',
    '@muminbook/web/ui/modals/useModal',
    '@muminbook/web/ui/windows/WorkspaceChooserDialog',
  ]) {
    assert.equal(isAllowedPackageImport('suhuf/src', specifier), true);
  }
});
