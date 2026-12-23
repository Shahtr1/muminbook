import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Capacitor's build-only CLI still requires plist 3, including in Capacitor 9.
// Keep this exception scoped to its current chain until upstream ships a fix.
const CAPACITOR_ADVISORY = 'https://github.com/advisories/GHSA-rwwr-mcmf-whxp';
const CAPACITOR_CHAIN = new Set([
  '@capacitor/cli',
  'native-run',
  'plist',
  'simple-plist',
  'xcode',
]);

function knownCapacitorFinding(name, vulnerabilities, visited = new Set()) {
  if (!CAPACITOR_CHAIN.has(name) || visited.has(name)) return false;
  const finding = vulnerabilities[name];
  if (!finding || !Array.isArray(finding.via) || finding.via.length === 0) return false;
  if (
    !Array.isArray(finding.nodes) ||
    finding.nodes.length === 0 ||
    finding.nodes.some((node) => node !== `node_modules/${name}`)
  ) {
    return false;
  }

  const next = new Set(visited).add(name);
  return finding.via.every((cause) =>
    typeof cause === 'string'
      ? knownCapacitorFinding(cause, vulnerabilities, next)
      : name === 'plist' &&
        cause.name === 'plist' &&
        cause.url === CAPACITOR_ADVISORY &&
        cause.severity === 'high',
  );
}

export function reviewAudit(full, production) {
  if (!full?.vulnerabilities || !production?.vulnerabilities) {
    throw new Error('npm audit did not return vulnerability data');
  }

  const productionHigh = Object.entries(production.vulnerabilities)
    .filter(([, finding]) => ['high', 'critical'].includes(finding.severity))
    .map(([name]) => name);
  const unexpected = Object.entries(full.vulnerabilities)
    .filter(
      ([name, finding]) =>
        ['high', 'critical'].includes(finding.severity) &&
        !knownCapacitorFinding(name, full.vulnerabilities),
    )
    .map(([name]) => name);

  return { productionHigh, unexpected };
}

function runAudit(args) {
  const result = spawnSync('npm', ['audit', '--audit-level=high', '--json', ...args], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error || ![0, 1].includes(result.status)) {
    throw new Error(`npm audit failed: ${result.error?.message ?? result.stderr}`);
  }
  return JSON.parse(result.stdout);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { productionHigh, unexpected } = reviewAudit(
      runAudit([]),
      runAudit(['--omit=dev']),
    );
    if (productionHigh.length || unexpected.length) {
      console.error('Production high or critical findings:', productionHigh);
      console.error('Unexpected high or critical findings:', unexpected);
      process.exitCode = 1;
    } else {
      console.log(
        'No unreviewed high or critical findings. Known development-only Capacitor plist advisory: GHSA-rwwr-mcmf-whxp.',
      );
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
