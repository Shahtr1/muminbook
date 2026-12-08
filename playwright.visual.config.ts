import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/visual',
  outputDir: './test-results/visual',
  workers: 2,
  use: {
    baseURL: 'http://localhost:5174',
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  expect: {
    toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.001 },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, hasTouch: true },
    },
  ],
  webServer: {
    command: 'npm run frontend -- --mode test --host --port 5174',
    cwd: 'packages/frontend',
    port: 5174,
    reuseExistingServer: !process.env.CI,
  },
});
