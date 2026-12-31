import { copyFileSync, mkdirSync } from 'node:fs';

copyFileSync(
  new URL('../package.json', import.meta.url),
  new URL('../dist/package.json', import.meta.url)
);

const icons = 'features/auth/icons/';
const source = new URL(`../src/${icons}`, import.meta.url);
const destination = new URL(`../dist/${icons}`, import.meta.url);
mkdirSync(destination, { recursive: true });
copyFileSync(
  new URL('muminbook-wordmark.png', source),
  new URL('muminbook-wordmark.png', destination)
);
