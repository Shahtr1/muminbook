import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/performance',
  outputDir: './test-results/performance',
  workers: 1,
  timeout: 240_000,
  use: {
    baseURL: 'http://127.0.0.1:5177',
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'npm exec -- vite build --mode test --outDir ../../test-results/performance-build && npm exec -- vite preview --mode test --outDir ../../test-results/performance-build --host 127.0.0.1 --port 5177 --strictPort',
    cwd: './packages/frontend',
    env: {
      NODE_ENV: 'production',
      VITE_API_URL: 'http://127.0.0.1:4179',
    },
    url: 'http://127.0.0.1:5177',
    timeout: 120_000,
  },
});
