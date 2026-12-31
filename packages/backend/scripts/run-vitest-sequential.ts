import { readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const rootDir = process.cwd();
const sourceDirectories = [
  'src',
  '../admin/server/src',
  '../explorer/server/src',
  '../suhuf/server/src',
];
const require = createRequire(import.meta.url);
const vitest = join(
  dirname(require.resolve('vitest/package.json')),
  'vitest.mjs'
);

const isTestFile = (file: string) =>
  /\.(test|spec)\.ts$/.test(file) && !file.includes('.d.ts');

function walk(dir: string, acc: string[] = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walk(full, acc);
    } else if (isTestFile(entry)) {
      acc.push(relative(rootDir, full));
    }
  }
  return acc;
}

const files = sourceDirectories
  .flatMap((dir) => walk(resolve(rootDir, dir)))
  .sort();

if (files.length === 0) {
  console.log('No test files found.');
  process.exit(0);
}

for (const file of files) {
  console.log(`\nRunning ${file}`);
  const nodeOptions = process.env.NODE_OPTIONS || '';
  const withHeap = nodeOptions.includes('--max-old-space-size')
    ? nodeOptions
    : `${nodeOptions} --max-old-space-size=8192`.trim();

  const result = spawnSync(
    process.execPath,
    [vitest, '--run', resolve(rootDir, file)],
    {
      cwd: rootDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_OPTIONS: withHeap,
      },
    }
  );

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('\nAll backend unit tests passed.');
