import { pathToFileURL } from 'node:url';

const requiredJobs = ['branch-name-policy', 'lint-and-format', 'e2e-selection'];

const selectedJobs = {
  backend: ['test-backend', 'build-backend'],
  frontend: ['test-frontend', 'build-frontend'],
  visual: ['visual'],
  android: ['android'],
};

export function checkCiResults(jobs, { eventName, refName } = {}) {
  const errors = [];
  const expectResult = (job, expected) => {
    const actual = jobs[job]?.result;
    if (actual !== expected) {
      errors.push(`${job}: expected ${expected}, got ${actual ?? 'missing'}`);
    }
  };

  for (const job of requiredJobs) {
    expectResult(job, 'success');
  }

  const selection = jobs['e2e-selection']?.outputs ?? {};
  const { full, fast, core, backend, frontend, visual, android } = selection;
  const flags = [core, backend, frontend, visual, android];
  let suites;
  try {
    suites = JSON.parse(fast);
  } catch {
    errors.push('E2E selection did not provide a valid fast suite array');
    return errors;
  }
  if (
    !['true', 'false'].includes(full) ||
    flags.some((flag) => !['true', 'false'].includes(flag)) ||
    !Array.isArray(suites) ||
    suites.some((suite) => !['smoke', 'explorer'].includes(suite)) ||
    new Set(suites).size !== suites.length ||
    (suites.includes('explorer') && !suites.includes('smoke')) ||
    (full === 'true' && suites.length > 0)
  ) {
    errors.push('CI selection contains invalid or conflicting outputs');
    return errors;
  }

  const fullRun =
    eventName === 'workflow_dispatch' ||
    (eventName === 'push' && ['main', 'develop'].includes(refName));
  if (fullRun && (full !== 'true' || flags.some((flag) => flag !== 'true'))) {
    errors.push('Protected branch and manual runs require all checks');
  }
  if (
    eventName === 'pull_request' &&
    full === 'false' &&
    !suites.includes('smoke')
  ) {
    errors.push('Pull requests require smoke or full E2E');
  }

  if (
    (core === 'true' && flags.some((flag) => flag !== 'true')) ||
    (backend === 'true' && visual !== 'true') ||
    (frontend === 'true' && (visual !== 'true' || android !== 'true')) ||
    ([core, backend, frontend].includes('true') && full !== 'true')
  ) {
    errors.push('CI selection omitted checks required by a selected workspace');
  }

  for (const [flag, jobIds] of Object.entries(selectedJobs)) {
    for (const job of jobIds) {
      expectResult(job, selection[flag] === 'true' ? 'success' : 'skipped');
    }
  }

  const coreResult = jobs['lint-and-format']?.outputs?.core_result;
  const expectedCore = core === 'true' ? 'success' : 'skipped';
  if (coreResult !== expectedCore) {
    errors.push(
      `Core tests: expected ${expectedCore}, got ${coreResult ?? 'missing'}`
    );
  }
  expectResult('e2e-full', full === 'true' ? 'success' : 'skipped');
  expectResult('e2e-fast', suites.length > 0 ? 'success' : 'skipped');
  return errors;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const errors = checkCiResults(JSON.parse(process.env.JOB_RESULTS), {
    eventName: process.env.GITHUB_EVENT_NAME,
    refName: process.env.GITHUB_REF_NAME,
  });
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('All required checks passed.');
  }
}
