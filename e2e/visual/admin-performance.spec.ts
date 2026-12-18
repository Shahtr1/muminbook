import { expect, test, type Page } from '@playwright/test';
import {
  suhufPerformanceOperations,
  sadaPerformanceOperations,
  suhufPlaybackPerformanceOperations,
  type AppAnalyticsSummary,
  type SadaPerformanceOperation,
  type SadaPerformanceRun,
  type SuhufPerformanceRun,
} from '@muminbook/core';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';

const apiOrigin = 'http://localhost:4005';
const endpoint = '/admin/superboard/performance';
const path = '/admin/superboard/performance';
const analyticsPath = '/admin/superboard/analytics';

function sadaRun(id: number, daysAgo: number): SadaPerformanceRun {
  const commit = String(id).repeat(40);
  return {
    runId: String(id),
    attempt: 1,
    commit,
    measuredAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    status: 'passed',
    profiles: (['desktop', 'mobile'] as const).map((name) => ({
      name,
      metrics: (
        Object.keys(sadaPerformanceOperations) as SadaPerformanceOperation[]
      ).map((operation) => ({
        operation,
        medianMs: 42 * id * (name === 'mobile' ? 4 : 1),
        maxMs: 60 * id * (name === 'mobile' ? 4 : 1),
        samples: 5,
      })),
    })),
  };
}

const analytics: AppAnalyticsSummary = {
  accounts: {
    total: 240,
    verified: 216,
    createdLast30Days: 36,
    createdPrevious30Days: 28,
    signedInLast30Days: 98,
  },
  registrations: [5, 9, 6, 12, 8, 13, 11, 4].map((count, index) => ({
    weekOf: new Date(Date.UTC(2026, 9, 26 + index * 7))
      .toISOString()
      .slice(0, 10),
    count,
  })),
  appUsage: { explorer: 44, sada: 27, suhuf: 68 },
};

function run(id: number, daysAgo: number): SuhufPerformanceRun {
  return {
    runId: String(id),
    attempt: 1,
    commit: String(id).repeat(40),
    measuredAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    status: 'passed',
    phases: [1, 2, 4].map((concurrentReaders) => ({
      concurrentReaders,
      metrics: suhufPerformanceOperations.map((operation, index) => ({
        operation,
        requests: 8 * concurrentReaders,
        failed: 0,
        throttled: 0,
        p50Ms: 4 + id + index + concurrentReaders,
        p95Ms: 10 + id * 2 + index + concurrentReaders * 2,
      })),
    })),
  };
}

async function mockAdmin(page: Page, mode = 'light') {
  await page.addInitScript(
    (colorMode) => localStorage.setItem('chakra-ui-color-mode', colorMode),
    mode
  );
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await mockNunitoSans(page);
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) => {
    if (new URL(route.request().url()).pathname === '/user') {
      return route.fulfill({
        json: {
          _id: '607010acc512b81c11234567',
          firstname: 'Sample',
          lastname: 'Admin',
          roles: ['admin'],
        },
      });
    }
    return route.fulfill({ json: [] });
  });
}

for (const mode of ['light', 'dark']) {
  test(`SuperBoard compares Sada playback timings in ${mode}`, async ({
    page,
  }, info) => {
    await mockAdmin(page, mode);
    await page.route(apiOrigin + endpoint, (route) =>
      route.fulfill({
        json: { version: 1, runs: [], sourceUnavailable: false },
      })
    );
    await page.route(apiOrigin + endpoint + '/sada', (route) =>
      route.fulfill({
        json: {
          version: 1,
          runs: [sadaRun(3, 0), sadaRun(2, 7)],
          sourceUnavailable: false,
        },
      })
    );
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: 'Sada playback' }).click();
    const region = page.getByRole('region', { name: 'Sada performance' });
    const table = region.getByRole('table', { name: 'Latest Sada timings' });
    const queue = table.getByRole('row', {
      name: /Open recitation list during playback/,
    });
    await expect(
      queue.getByRole('cell', { name: '126', exact: true })
    ).toBeVisible();
    await region.getByLabel('Browser profile').selectOption('mobile');
    await expect(
      queue.getByRole('cell', { name: '504', exact: true })
    ).toBeVisible();
    const trend = region.getByRole('region', { name: 'Recent Sada timings' });
    await expect(trend.getByRole('listitem')).toHaveText([/504 ms/, /336 ms/]);
    await expect(
      region.getByRole('link', { name: 'View GitHub run' })
    ).toHaveAttribute(
      'href',
      'https://github.com/Shahtr1/muminbook/actions/runs/3/attempts/1'
    );
    await page.screenshot({
      path: info.outputPath('sada-performance.png'),
      animations: 'disabled',
    });
    await page.route(apiOrigin + endpoint + '/suhuf-playback', (route) =>
      route.fulfill({
        json: {
          version: 1,
          runs: [
            {
              ...sadaRun(4, 0),
              profiles: [
                {
                  name: 'desktop',
                  metrics: Object.keys(suhufPlaybackPerformanceOperations).map(
                    (operation) => ({
                      operation,
                      medianMs: 60,
                      maxMs: 90,
                      samples: 3,
                    })
                  ),
                },
              ],
            },
          ],
          sourceUnavailable: false,
        },
      })
    );
    await page.getByRole('tab', { name: 'Suhuf playback' }).click();
    const suhuf = page.getByRole('region', {
      name: 'Suhuf performance',
      exact: true,
    });
    const suhufTable = suhuf.getByRole('table', {
      name: 'Latest Suhuf timings',
    });
    await expect(
      suhufTable.getByRole('row', { name: /Sidebar rail · warm ayah ready/ })
    ).toBeVisible();
    await expect(
      suhufTable.getByRole('row', { name: /Max Area · warm ayah ready/ })
    ).toBeVisible();
    await page.screenshot({
      path: info.outputPath('suhuf-playback-performance.png'),
      animations: 'disabled',
    });
  });

  test(`SuperBoard defaults to Analytics and keeps its tabs visible in ${mode}`, async ({
    page,
    hasTouch,
  }, info) => {
    await mockAdmin(page, mode);
    await page.route(apiOrigin + analyticsPath, (route) =>
      route.fulfill({ json: analytics })
    );
    await page.route(apiOrigin + endpoint, (route) =>
      route.fulfill({
        json: { version: 1, runs: [], sourceUnavailable: false },
      })
    );
    await page.goto('/admin/superboard', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(analyticsPath);
    const nav = page.getByRole('navigation', { name: 'SuperBoard views' });
    await expect(nav.getByRole('link')).toHaveText([
      'Analytics',
      'Performance',
    ]);
    await expect(nav.getByRole('link', { name: 'Analytics' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    if (hasTouch) {
      const sidebar = page.getByRole('complementary', {
        name: 'Admin navigation',
      });
      const users = sidebar.getByRole('link', { name: 'Users', exact: true });
      const performance = nav.getByRole('link', { name: 'Performance' });
      for (const property of [
        'color',
        'font-size',
        'font-weight',
        'padding',
        'border-bottom-width',
      ]) {
        await expect(performance).toHaveCSS(
          property,
          await users.evaluate(
            (tab, name) => getComputedStyle(tab).getPropertyValue(name),
            property
          )
        );
      }
      const sidebarActiveLabel = sidebar.getByText('Superboard', {
        exact: true,
      });
      const analyticsTab = nav.getByRole('link', { name: 'Analytics' });
      await expect(analyticsTab).toHaveCSS(
        'border-bottom-color',
        await sidebarActiveLabel
          .locator('..')
          .evaluate((tab) => getComputedStyle(tab).borderBottomColor)
      );
    }
    await expect(
      page
        .getByRole('region', { name: 'Registrations by week' })
        .getByRole('listitem')
    ).toHaveCount(8);
    const usage = page.getByRole('region', { name: 'App usage' });
    await expect(usage.getByRole('listitem')).toHaveText([
      'Suhuf68',
      'Explorer44',
      'Sada27',
    ]);
    await expect(
      page.getByRole('link', { name: 'View users' })
    ).toHaveAttribute('href', '/admin/users');
    await page.screenshot({
      path: info.outputPath('analytics.png'),
      animations: 'disabled',
    });

    await page.setViewportSize({ ...page.viewportSize()!, height: 460 });
    const adminContent = page.getByRole('region', { name: 'Admin content' });
    await usage.scrollIntoViewIfNeeded();
    await expect(
      page.getByRole('heading', { name: 'SuperBoard', exact: true })
    ).not.toBeInViewport();
    await expect
      .poll(async () =>
        Math.abs(
          (await nav.boundingBox())!.y - (await adminContent.boundingBox())!.y
        )
      )
      .toBeLessThanOrEqual(1);
    await expect(usage).toBeInViewport();
    if (hasTouch) {
      await page.screenshot({
        path: info.outputPath('analytics-apps.png'),
        animations: 'disabled',
      });
    }
    await nav.getByRole('link', { name: 'Performance' }).click();
    await expect(page).toHaveURL(path);
    await expect(
      nav.getByRole('link', { name: 'Performance' })
    ).toHaveAttribute('aria-current', 'page');
  });

  test(`SuperBoard shows the latest benchmark and an operation trend in ${mode}`, async ({
    page,
    hasTouch,
  }, info) => {
    await mockAdmin(page, mode);
    await page.route(apiOrigin + endpoint, (route) =>
      route.fulfill({
        json: {
          version: 1,
          sourceUnavailable: false,
          runs: [run(3, 0), run(2, 7), run(1, 14)],
        },
      })
    );
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(path);
    const region = page.getByRole('region', {
      name: 'Performance',
      exact: true,
    });
    await expect(region.getByText('Passed', { exact: true })).toBeVisible();
    await expect(
      region.getByRole('link', { name: 'View GitHub run' })
    ).toHaveAttribute(
      'href',
      'https://github.com/Shahtr1/muminbook/actions/runs/3/attempts/1'
    );
    const trend = region.getByRole('region', { name: 'p95 trend' });
    await expect(trend.getByText('28 ms')).toBeVisible();
    const table = region.getByRole('table', {
      name: 'Latest benchmark operations',
    });
    await expect(
      table.getByRole('row', { name: /Save reading position/ })
    ).toContainText('32');
    await page.screenshot({
      path: info.outputPath('performance.png'),
      animations: 'disabled',
    });
    if (hasTouch) {
      const scrollArea = region.getByLabel('Scroll benchmark table');
      await scrollArea.scrollIntoViewIfNeeded();
      await expect(scrollArea).toBeInViewport({ ratio: 0.9 });
      await page.screenshot({
        path: info.outputPath('performance-table.png'),
        animations: 'disabled',
      });
      await scrollArea.focus();
      for (let step = 0; step < 10; step++) {
        await page.keyboard.press('ArrowRight');
      }
      await expect(
        table.getByRole('columnheader', { name: 'HTTP 429' })
      ).toBeInViewport();
    }

    await region.getByLabel('Concurrent readers').selectOption('1');
    await region.getByLabel('Trend operation').selectOption('workspace-open');
    await expect(trend.getByText('18 ms')).toBeVisible();
    await expect(
      table
        .getByRole('row', { name: /Open workspace/ })
        .getByRole('cell', { name: '8', exact: true })
        .last()
    ).toBeVisible();
    expect(
      await region.evaluate(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    ).toBe(true);
  });
}

test('Analytics can retry and show zero app opens', async ({ page }) => {
  await mockAdmin(page);
  await page.route(apiOrigin + analyticsPath, (route) =>
    route.fulfill({
      json: { ...analytics, appUsage: { explorer: 0, sada: 0, suhuf: 0 } },
    })
  );
  await page.route(
    apiOrigin + analyticsPath,
    (route) => route.fulfill({ status: 503, json: { message: 'Unavailable' } }),
    { times: 1 }
  );
  await page.goto(analyticsPath, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Retry loading text' }).click();
  await expect(page.getByText('No app opens recorded yet.')).toBeVisible();
});

test('SuperBoard handles loading, unavailable, empty and stale reports', async ({
  page,
}) => {
  await mockAdmin(page);
  const release = Promise.withResolvers<void>();
  let calls = 0;
  await page.route(apiOrigin + endpoint, async (route) => {
    calls++;
    if (calls === 1) {
      await release.promise;
      return route.fulfill({ status: 503, json: { message: 'Unavailable' } });
    }
    if (calls === 2)
      return route.fulfill({
        json: { version: 1, runs: [], sourceUnavailable: false },
      });
    return route.fulfill({
      json: { version: 1, runs: [run(1, 12)], sourceUnavailable: true },
    });
  });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(
    page.getByRole('status', { name: 'Loading performance' })
  ).toBeVisible();
  release.resolve();
  await page.getByRole('button', { name: 'Retry loading text' }).click();
  await expect(
    page.getByText('No benchmark runs have been published yet.')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Refresh results' }).click();
  await expect(page.getByRole('alert')).toHaveText('Could not refresh reports');
  await expect(
    page.getByRole('table', { name: 'Latest benchmark operations' })
  ).toBeVisible();
});
