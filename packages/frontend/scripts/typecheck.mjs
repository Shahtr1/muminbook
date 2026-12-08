import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const packageJson = import.meta.resolve('@typescript/native/package.json');
const compilerPath = fileURLToPath(new URL('./bin/tsc', packageJson));
const project = fileURLToPath(new URL('../tsconfig.json', import.meta.url));
const result = spawnSync(
  process.execPath,
  [compilerPath, '--noEmit', '-p', project],
  {
    stdio: 'inherit',
  }
);

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
