import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewAudit } from './check-dependency-audit.mjs';

function knownFindings() {
  return {
    vulnerabilities: {
      plist: {
        severity: 'high',
        nodes: ['node_modules/plist'],
        via: [
          {
            name: 'plist',
            severity: 'high',
            url: 'https://github.com/advisories/GHSA-rwwr-mcmf-whxp',
          },
        ],
      },
      'simple-plist': {
        severity: 'high',
        nodes: ['node_modules/simple-plist'],
        via: ['plist'],
      },
      xcode: {
        severity: 'high',
        nodes: ['node_modules/xcode'],
        via: ['simple-plist'],
      },
      'native-run': {
        severity: 'high',
        nodes: ['node_modules/native-run'],
        via: ['plist'],
      },
      '@capacitor/cli': {
        severity: 'high',
        nodes: ['node_modules/@capacitor/cli'],
        via: ['plist', 'native-run', 'xcode'],
      },
    },
  };
}

test('allows only the known development Capacitor advisory', () => {
  assert.deepEqual(reviewAudit(knownFindings(), { vulnerabilities: {} }), {
    productionHigh: [],
    unexpected: [],
  });
});

test('rejects another high advisory on plist or its dependency chain', () => {
  const full = knownFindings();
  full.vulnerabilities.plist.via.push({
    name: 'plist',
    severity: 'high',
    url: 'https://github.com/advisories/GHSA-other',
  });
  assert.deepEqual(reviewAudit(full, { vulnerabilities: {} }).unexpected.sort(), [
    '@capacitor/cli',
    'native-run',
    'plist',
    'simple-plist',
    'xcode',
  ]);
});

test('rejects high findings in production and outside Capacitor', () => {
  const full = knownFindings();
  full.vulnerabilities.other = {
    severity: 'high',
    nodes: ['node_modules/other'],
    via: [],
  };
  assert.deepEqual(
    reviewAudit(full, {
      vulnerabilities: { plist: { severity: 'high' } },
    }),
    { productionHigh: ['plist'], unexpected: ['other'] },
  );
});
