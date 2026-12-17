import { expect, test } from '@playwright/test';

const apiOrigin = 'http://localhost:4005';
const syncPath = '/admin/quran-sync';
const initialStatus = {
  configured: true,
  hasActiveEdition: true,
  lastCheckedAt: '2026-12-04T12:00:00.000Z',
  due: true,
  running: false,
  activeOperation: null,
  lastResult: null,
  verification: null,
};

for (const colorMode of ['light', 'dark']) {
  test(`admin checks and syncs the Quran dataset in ${colorMode} mode`, async ({
    page,
    hasTouch,
  }, testInfo) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      colorMode
    );
    await page.route('https://fonts.googleapis.com/**', (route) =>
      route.abort()
    );
    await page.route('**/backend-hosting.json', (route) =>
      route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
    );

    let attempts = 0;
    let checking = false;
    let synced = false;
    let checkedCount: number | null = null;
    let recitationCount = 0;
    let translationResult: 'verified' | 'updated' | null = null;
    await page.route(`${apiOrigin}/**`, (route) => {
      const request = route.request();
      const { pathname } = new URL(request.url());
      if (pathname === '/user') {
        return route.fulfill({
          json: {
            _id: '607010acc512b81c11234567',
            firstname: 'Amina',
            lastname: 'Khan',
            roles: ['admin'],
          },
        });
      }
      if (pathname === `${syncPath}/check` && request.method() === 'POST') {
        attempts += 1;
        checking = true;
        return route.fulfill({ status: 202, json: { started: true } });
      }
      if (pathname === syncPath && request.method() === 'POST') {
        synced = true;
        return route.fulfill({ status: 202, json: { started: true } });
      }
      if (pathname.startsWith(`${syncPath}/recitations`)) {
        if (pathname.endsWith('/check')) checkedCount = 21;
        else if (request.method() === 'POST') {
          recitationCount = 21;
          checkedCount = null;
        }
        return route.fulfill({
          json: {
            configured: true,
            count: recitationCount,
            syncedAt: recitationCount ? '2026-12-17T10:00:00.000Z' : null,
            checkedCount,
            due: !recitationCount,
          },
        });
      }
      if (pathname.startsWith(`${syncPath}/sahih`)) {
        if (request.method() === 'POST') {
          translationResult = pathname.endsWith('/check')
            ? 'verified'
            : 'updated';
          return route.fulfill({ status: 202, json: { started: true } });
        }
        return route.fulfill({
          json: {
            ...initialStatus,
            due: translationResult !== 'updated',
            lastResult: translationResult,
            verification:
              translationResult === 'verified' ? { ayat: 6236 } : null,
          },
        });
      }
      if (pathname === syncPath) {
        if (synced) {
          return route.fulfill({
            json: { ...initialStatus, due: false, lastResult: 'updated' },
          });
        }
        if (checking) {
          return route.fulfill({
            json: { ...initialStatus, running: true, activeOperation: 'check' },
          });
        }
        if (attempts === 1) {
          return route.fulfill({
            json: { ...initialStatus, lastResult: 'check-failed' },
          });
        }
        if (attempts === 2) {
          return route.fulfill({
            json: {
              ...initialStatus,
              lastResult: 'verified',
              verification: { ayat: 6236 },
            },
          });
        }
        return route.fulfill({ json: initialStatus });
      }
      return route.fulfill({ json: [] });
    });

    await page.goto(syncPath, { waitUntil: 'domcontentloaded' });
    const main = page.getByRole('main', { name: 'Quran sync' });
    const sidebar = page.getByRole('complementary', {
      name: 'Admin navigation',
    });
    const destination = sidebar.getByRole('link', {
      name: 'Quran sync',
      exact: true,
    });
    if (!hasTouch) {
      await expect(destination.locator('svg')).toBeVisible();
      await expect(destination.locator('svg path')).toHaveCount(2);
      await expect(destination.locator('svg')).toHaveCSS(
        'fill',
        await destination
          .getByText('Quran sync')
          .evaluate((label) => getComputedStyle(label).color)
      );
      await sidebar.screenshot({
        path: testInfo.outputPath('quran-sync-navigation.png'),
        animations: 'disabled',
      });
    }
    const check = main.getByRole('button', { name: 'Check dataset' });
    const sync = main.getByRole('button', { name: 'Sync now' });

    await expect(check).toBeEnabled();
    await expect(sync).toHaveCount(0);
    await check.click();
    await expect(
      main.getByRole('button', { name: 'Checking dataset…' })
    ).toBeDisabled();
    checking = false;
    await expect(main.getByRole('alert')).toHaveText(
      'The dataset check failed.'
    );
    await expect(main.getByText('Quran sync is due')).toBeVisible();

    await check.click();
    await expect(
      main.getByRole('button', { name: 'Checking dataset…' })
    ).toBeDisabled();
    checking = false;
    await expect(sync).toBeEnabled();
    await expect(main.getByText('Ayat verified')).toBeVisible();
    await expect(main.getByText('6,236', { exact: true })).toBeVisible();
    await main.getByRole('button', { name: 'Check recitations' }).click();
    await expect(main.getByText('21 recording sets verified.')).toBeVisible();
    await main.getByRole('button', { name: 'Sync recitations now' }).click();
    await expect(
      main.getByText(/21 recording sets · Last synced/)
    ).toBeVisible();
    expect(
      await main.evaluate(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    ).toBe(true);
    await main.screenshot({
      path: testInfo.outputPath('verified-dataset.png'),
      animations: 'disabled',
    });

    await sync.click();
    await expect(
      main.getByText('Published the latest Quran dataset.')
    ).toBeVisible();
    await expect(check).toBeEnabled();
    const translation = main.getByRole('region', {
      name: 'Saheeh International',
    });
    await translation
      .getByRole('button', { name: 'Check translation' })
      .click();
    await expect(translation.getByText('6,236', { exact: true })).toBeVisible();
    await translation.screenshot({
      path: testInfo.outputPath('verified-translation.png'),
      animations: 'disabled',
    });
    await translation
      .getByRole('button', { name: 'Sync translation now' })
      .click();
    await expect(
      translation.getByText(
        'Published the latest Saheeh International dataset.'
      )
    ).toBeVisible();
  });
}
