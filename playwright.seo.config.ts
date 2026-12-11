import { defineConfig } from '@playwright/test';

const preview = 'http://127.0.0.1:4178';
const testOrigin = process.env.SEO_TEST_ORIGIN;

export default defineConfig({
  testDir: './e2e/seo',
  use: { baseURL: testOrigin ?? preview },
  webServer: testOrigin
    ? undefined
    : {
        command:
          'npm run build:frontend && npm run preview --workspace=@muminbook/frontend -- --host 127.0.0.1 --port 4178 --strictPort',
        env: { VITE_API_URL: 'http://localhost:4004' },
        url: preview,
        timeout: 120_000,
      },
});
