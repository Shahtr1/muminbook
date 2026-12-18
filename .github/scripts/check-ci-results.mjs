import { pathToFileURL } from 'node:url';

const requiredJobs = [
  'branch-name-policy',
  'lint-and-format',
  'test-backend',
  'test-frontend',
  'build-backend',
  'build-frontend',
  'e2e-selection',
  'visual',
];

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

  const { full, fast, android } = jobs['e2e-selection']?.outputs ?? {};
  let suites;
  try {
    suites = JSON.parse(fast);
  } catch {
    errors.push('E2E selection did not provide a valid fast suite array');
    return errors;
  }
  if (
    !['true', 'false'].includes(full) ||
    !['true', 'false'].includes(android) ||
    !Array.isArray(suites) ||
    suites.some((suite) => !['smoke', 'explorer'].includes(suite)) ||
    new Set(suites).size !== suites.length ||
    (suites.includes('explorer') && !suites.includes('smoke')) ||
    (full === 'true' && suites.length > 0)
  ) {
    errors.push('E2E selection contains invalid or conflicting suites');
    return errors;
  }

  const fullRun =
    eventName === 'workflow_dispatch' ||
    (eventName === 'push' && ['main', 'develop'].includes(refName));
  if (fullRun && full !== 'true') {
    errors.push('Protected branch and manual runs require full E2E');
  }
  if (fullRun && android !== 'true') {
    errors.push('Protected branch and manual runs require Android checks');
  }
  if (
    eventName === 'pull_request' &&
    full === 'false' &&
    !suites.includes('smoke')
  ) {
    errors.push('Pull requests require smoke or full E2E');
  }

  expectResult('e2e-full', full === 'true' ? 'success' : 'skipped');
  expectResult('e2e-fast', suites.length > 0 ? 'success' : 'skipped');
  expectResult('android', android === 'true' ? 'success' : 'skipped');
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
