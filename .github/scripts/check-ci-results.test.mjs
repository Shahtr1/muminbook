import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCiResults } from './check-ci-results.mjs';

function successfulJobs({
  full = 'true',
  fast = [],
  core = full,
  backend = full,
  frontend = full,
  visual = full,
  android = full,
} = {}) {
  const result = (flag) => (flag === 'true' ? 'success' : 'skipped');
  return {
    'branch-name-policy': { result: 'success' },
    'lint-and-format': {
      result: 'success',
      outputs: { core_result: result(core) },
    },
    'test-backend': { result: result(backend) },
    'test-frontend': { result: result(frontend) },
    'build-backend': { result: result(backend) },
    'build-frontend': { result: result(frontend) },
    'e2e-selection': {
      result: 'success',
      outputs: {
        full,
        fast: JSON.stringify(fast),
        core,
        backend,
        frontend,
        visual,
        android,
      },
    },
    'e2e-fast': { result: fast.length > 0 ? 'success' : 'skipped' },
    'e2e-full': { result: full === 'true' ? 'success' : 'skipped' },
    visual: { result: result(visual) },
    android: { result: result(android) },
  };
}

test('allows full E2E and intentionally skipped fast E2E', () => {
  assert.deepEqual(
    checkCiResults(successfulJobs(), { eventName: 'pull_request' }),
    []
  );
});

test('allows smoke and Explorer on PRs, or no E2E on unrelated feature pushes', () => {
  for (const fast of [['smoke'], ['smoke', 'explorer']]) {
    assert.deepEqual(
      checkCiResults(successfulJobs({ full: 'false', fast }), {
        eventName: 'pull_request',
      }),
      []
    );
  }
  assert.deepEqual(
    checkCiResults(successfulJobs({ full: 'false' }), {
      eventName: 'push',
      refName: 'feature/docs',
    }),
    []
  );
});

test('fails when any required job fails, is cancelled, is skipped, or is missing', () => {
  for (const result of ['failure', 'cancelled', 'skipped', undefined]) {
    for (const job of Object.keys(successfulJobs()).filter(
      (job) => job !== 'e2e-fast'
    )) {
      const jobs = successfulJobs();
      if (result === undefined) {
        delete jobs[job];
      } else {
        jobs[job].result = result;
      }
      assert.ok(checkCiResults(jobs).length > 0, `${job}: ${result}`);
    }
  }
});

test('fails if selected fast E2E skips', () => {
  const jobs = successfulJobs({ full: 'false', fast: ['smoke'] });
  jobs['e2e-fast'].result = 'skipped';
  assert.ok(checkCiResults(jobs).length > 0);
});

test('allows independent backend and frontend execution while requiring full E2E', () => {
  for (const selection of [
    { core: 'false', frontend: 'false', android: 'false' },
    { core: 'false', backend: 'false' },
  ]) {
    const jobs = successfulJobs(selection);
    assert.deepEqual(checkCiResults(jobs, { eventName: 'pull_request' }), []);
    jobs['e2e-full'].result = 'skipped';
    assert.ok(checkCiResults(jobs, { eventName: 'pull_request' }).length > 0);
  }
});

test('fails when Core coverage is unexpectedly skipped or absent', () => {
  for (const result of ['skipped', 'failure', 'cancelled', undefined]) {
    const jobs = successfulJobs();
    jobs['lint-and-format'].outputs.core_result = result;
    assert.ok(
      checkCiResults(jobs).some((error) => error.includes('Core tests'))
    );
  }
});

test('requires intentionally skipped jobs to return a skipped result', () => {
  const docsOnly = successfulJobs({ full: 'false', fast: ['smoke'] });
  assert.deepEqual(checkCiResults(docsOnly, { eventName: 'pull_request' }), []);
  for (const job of [
    'test-backend',
    'test-frontend',
    'build-backend',
    'build-frontend',
    'visual',
    'android',
  ]) {
    const jobs = structuredClone(docsOnly);
    delete jobs[job];
    assert.ok(checkCiResults(jobs).length > 0, job);
  }
});

test('rejects omitted cross-workspace checks even when job results match the flags', () => {
  for (const selection of [
    { backend: 'false' },
    { core: 'false', frontend: 'false', visual: 'false' },
    { core: 'false', backend: 'false', android: 'false' },
    { full: 'false', backend: 'true', visual: 'true', fast: ['smoke'] },
  ]) {
    const jobs = successfulJobs(selection);
    assert.ok(
      checkCiResults(jobs, { eventName: 'pull_request' }).some((error) =>
        error.includes('omitted checks')
      )
    );
  }
});

test('allows Android to skip only when the selection says it can', () => {
  const jobs = successfulJobs({
    full: 'false',
    fast: ['smoke'],
    android: 'false',
  });
  assert.deepEqual(checkCiResults(jobs, { eventName: 'pull_request' }), []);
  jobs.android.result = 'failure';
  assert.ok(checkCiResults(jobs).length > 0);
});

test('rejects missing, invalid, conflicting, and duplicate selector output', () => {
  for (const outputs of [
    { full: '', fast: '[]', android: 'true' },
    { full: 'false', fast: 'invalid', android: 'true' },
    { full: 'false', fast: 'null', android: 'true' },
    { full: 'false', fast: '["unexpected"]', android: 'true' },
    { full: 'false', fast: '["explorer"]', android: 'true' },
    { full: 'false', fast: '["smoke", "smoke"]', android: 'true' },
    { full: 'true', fast: '["smoke"]', android: 'true' },
    { full: 'true', fast: '[]', android: '' },
  ]) {
    const jobs = successfulJobs();
    jobs['e2e-selection'].outputs = {
      ...jobs['e2e-selection'].outputs,
      ...outputs,
    };
    assert.ok(checkCiResults(jobs).length > 0, JSON.stringify(outputs));
  }
  for (const key of [
    'full',
    'fast',
    'core',
    'backend',
    'frontend',
    'visual',
    'android',
  ]) {
    const jobs = successfulJobs();
    delete jobs['e2e-selection'].outputs[key];
    assert.ok(checkCiResults(jobs).length > 0, key);
  }
});

test('requires Android on protected branch pushes and full manual runs', () => {
  const jobs = successfulJobs({ android: 'false' });
  for (const context of [
    { eventName: 'push', refName: 'main' },
    { eventName: 'push', refName: 'develop' },
    { eventName: 'workflow_dispatch' },
  ]) {
    assert.ok(checkCiResults(jobs, context).length > 0);
  }
});

test('rejects missing smoke on a PR or missing full E2E on protected and manual runs', () => {
  const jobs = successfulJobs({ full: 'false' });
  for (const context of [
    { eventName: 'pull_request' },
    { eventName: 'push', refName: 'main' },
    { eventName: 'push', refName: 'develop' },
    { eventName: 'workflow_dispatch' },
  ]) {
    assert.ok(
      checkCiResults(jobs, context).length > 0,
      JSON.stringify(context)
    );
  }
});
