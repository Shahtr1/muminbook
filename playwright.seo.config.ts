import { defineConfig } from '@playwright/test';

const preview = 'http://127.0.0.1:4178';
const testOrigin = process.env.SEO_TEST_ORIGIN;
const previewCommand =
  'npm run preview --workspace=@muminbook/frontend -- --host 127.0.0.1 --port 4178 --strictPort';

export default defineConfig({
  testDir: './e2e/seo',
  use: { baseURL: testOrigin ?? preview },
  webServer: testOrigin
    ? undefined
    : {
        command:
          process.env.SEO_TEST_EXISTING_BUILD === 'true'
            ? previewCommand
            : `npm run build:frontend && ${previewCommand}`,
        env: {
          VITE_API_URL: process.env.SEO_TEST_API_URL ?? 'http://localhost:4004',
        },
        url: preview,
        timeout: 120_000,
      },
});
