import {
  existsSync,
  globSync,
  readFileSync,
  readdirSync,
  statSync,
} from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const packages = resolve(root, 'packages');
const allowed = {
  'frontend/src': ['admin', 'core', 'explorer', 'sada', 'suhuf', 'web'],
  'backend/src': [
    'admin-server',
    'core',
    'explorer-server',
    'server',
    'suhuf-server',
  ],
  'admin/src': ['core', 'web'],
  'admin/server/src': ['core', 'server'],
  'explorer/src': ['core', 'web'],
  'explorer/server/src': ['core', 'server'],
  'sada/src': ['core', 'web'],
  'suhuf/src': ['core', 'web'],
  'suhuf/server/src': ['core', 'server'],
  'platform/web/src': ['core'],
  'platform/server/src': ['core'],
  'platform/core/src': [],
};

const manifests = Object.keys(allowed).map((scope) => {
  const directory = resolve(packages, dirname(scope));
  const manifest = JSON.parse(
    readFileSync(resolve(directory, 'package.json'), 'utf8')
  );
  return { scope, directory, manifest };
});
const byName = new Map(manifests.map((entry) => [entry.manifest.name, entry]));

export function workspaceLayoutViolations() {
  const { workspaces } = JSON.parse(
    readFileSync(resolve(root, 'package.json'), 'utf8')
  );
  const registered = new Set(
    globSync(
      workspaces.map((pattern) => `${pattern}/package.json`),
      { cwd: root }
    ).map((file) => resolve(root, dirname(file)))
  );
  const governed = new Set(manifests.map(({ directory }) => directory));
  const violations = [];

  for (const directory of registered) {
    if (!governed.has(directory))
      violations.push(`${directory} needs a workspace boundary`);
  }

  const exportTargets = (value) =>
    typeof value === 'string'
      ? [value]
      : Object.values(value ?? {}).flatMap(exportTargets);

  for (const { directory, manifest } of manifests) {
    const { name } = manifest;
    const source = resolve(directory, 'src');
    if (!registered.has(directory))
      violations.push(`${name} is missing from npm workspaces`);
    if (!statSync(source, { throwIfNoEntry: false })?.isDirectory()) {
      violations.push(`${name} needs a src directory`);
      continue;
    }

    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (
        entry.isFile() &&
        /\.[cm]?[jt]sx?$/.test(entry.name) &&
        !/\.(?:config|setup)\.[cm]?[jt]sx?$/.test(entry.name)
      ) {
        violations.push(
          `${name} has an implementation file outside src or scripts: ${entry.name}`
        );
      }
    }
    for (const test of globSync(
      'src/**/*.{test,spec}.{ts,tsx,js,jsx,mjs,cjs,mts,cts}',
      { cwd: directory }
    )) {
      if (!test.split(/[\\/]/).includes('__tests__')) {
        violations.push(
          `${name} must place ${test} in its module's __tests__ directory`
        );
      }
    }
    const output = resolve(directory, 'dist');
    for (const target of exportTargets(manifest.exports)) {
      const file = resolve(directory, target);
      if (file.startsWith(source + sep) && existsSync(file)) continue;
      if (file.startsWith(output + sep)) continue;
      violations.push(
        `${name} export ${target} must resolve to source in src or build output in dist`
      );
    }
  }
  return violations;
}

export function isAllowedPackageImport(scope, specifier) {
  const match = specifier.match(/^@muminbook\/([^/]+)(?:\/(.*))?$/);
  if (!match) return true;
  const [, packageName, subpath] = match;
  if (!allowed[scope]?.includes(packageName)) return false;
  const target = byName.get(`@muminbook/${packageName}`)?.manifest;
  return Boolean(
    target &&
    Object.hasOwn(target.exports ?? {}, subpath ? `./${subpath}` : '.')
  );
}

export function workspaceDependencyViolations() {
  const sections = [
    'dependencies',
    'devDependencies',
    'optionalDependencies',
    'peerDependencies',
  ];
  const violations = [];
  for (const { scope, directory, manifest } of manifests) {
    for (const section of sections) {
      for (const [name, version] of Object.entries(manifest[section] ?? {})) {
        const alias = version.match(/^npm:(@muminbook\/[^@]+)(?:@|$)/)?.[1];
        const local = version.startsWith('file:')
          ? manifests.find(
              (entry) =>
                entry.directory === resolve(directory, version.slice(5))
            )?.manifest.name
          : undefined;
        const target = alias ?? local ?? name;
        if (
          target.startsWith('@muminbook/') &&
          !allowed[scope].includes(target.slice('@muminbook/'.length))
        ) {
          violations.push(`${manifest.name} ${section} includes ${name}`);
        }
      }
    }
  }
  return violations;
}
