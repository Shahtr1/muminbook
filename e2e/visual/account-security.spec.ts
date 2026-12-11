import { expect, test } from '@playwright/test';

const apiOrigin = 'http://localhost:4005';

test('explains permanent loss before requesting a confirmation code', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() =>
    localStorage.setItem('chakra-ui-color-mode', 'dark')
  );
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/user')
      return route.fulfill({
        json: {
          _id: 'user',
          firstname: 'Amina',
          lastname: 'Khan',
          email: 'amina@example.test',
          roles: ['user'],
          verified: true,
        },
      });
    if (pathname === '/auth/csrf')
      return route.fulfill({ json: { csrfToken: 'account-test' } });
    if (pathname.startsWith('/user/account/deletion'))
      return route.fulfill({ json: {} });
    return route.fulfill({ json: [] });
  });
  await page.goto('/settings-and-privacy');
  const main = page.getByRole('main', { name: 'Settings & Privacy' });
  await expect(
    main.getByText(/Deleting your account permanently removes/)
  ).toBeVisible();
  await expect(
    main.getByRole('link', { name: 'Download your data first' })
  ).toBeVisible();
  await main.getByRole('button', { name: 'Start account deletion' }).click();
  await main.getByLabel('Current password').fill('a strong password');
  await main.getByRole('button', { name: 'Email confirmation code' }).click();
  await expect(
    main.getByText(/Permanent deletion cannot be undone/)
  ).toBeVisible();
  await main.screenshot({
    path: testInfo.outputPath('confirm-deletion.png'),
    animations: 'disabled',
  });
  await main.getByLabel('Email confirmation code').fill('123456');
  await main
    .getByRole('button', { name: 'Permanently delete account' })
    .click();
  await expect(
    page.getByText('Your account is closed and its data is being deleted.')
  ).toBeVisible();
});
