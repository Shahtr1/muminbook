import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packages = fileURLToPath(new URL('../packages/', import.meta.url));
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
  'admin/server': ['core', 'server'],
  'explorer/src': ['core', 'web'],
  'explorer/server': ['core', 'server'],
  'sada/src': ['core', 'web'],
  'suhuf/src': ['core', 'web'],
  'suhuf/server': ['core', 'server'],
  'platform/web/src': ['core'],
  'platform/server/src': ['core'],
  'platform/core/src': [],
};

const manifests = Object.keys(allowed).map((scope) => {
  const directory = resolve(
    packages,
    scope.endsWith('/src') ? dirname(scope) : scope
  );
  const manifest = JSON.parse(
    readFileSync(resolve(directory, 'package.json'), 'utf8')
  );
  return { scope, directory, manifest };
});
const byName = new Map(manifests.map((entry) => [entry.manifest.name, entry]));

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
