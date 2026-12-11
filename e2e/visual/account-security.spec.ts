import { expect, test } from '@playwright/test';

const apiOrigin = 'http://localhost:4005';

test('keeps the Profile badge plain on hover and centers Logout', async ({
  page,
}, testInfo) => {
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    testInfo.project.name === 'mobile' ? 'dark' : 'light'
  );
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) =>
    route.fulfill({
      json:
        new URL(route.request().url()).pathname === '/user'
          ? {
              _id: 'user',
              firstname: 'Amina',
              lastname: 'Khan',
              email: 'amina@example.test',
              roles: ['user'],
              verified: false,
            }
          : [],
    })
  );

  await page.goto('/profile', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Me', exact: true }).click();
  const menu = page.getByRole('menu');
  const profile = menu.getByRole('menuitem', { name: 'Profile Attention' });
  const label = profile.getByText('Profile', { exact: true });
  const badge = profile.getByText('Attention', { exact: true });
  await expect(badge).toBeVisible();
  await expect(label).toHaveCSS('text-decoration-line', 'none');
  if (testInfo.project.name === 'desktop') {
    await badge.hover();
    await expect(label).toHaveCSS('text-decoration-line', 'underline');
    await expect(profile).toHaveCSS('text-decoration-line', 'none');
    await expect(badge).toHaveCSS('text-decoration-line', 'none');
  }

  const logout = menu.getByRole('menuitem', { name: 'Logout' });
  const spaces = await logout.getByText('Logout').evaluate((label) => {
    const row = label.closest('[role="menuitem"]')!.getBoundingClientRect();
    const menu = label.closest('[role="menu"]')!;
    const bottomBorder = parseFloat(getComputedStyle(menu).borderBottomWidth);
    const text = label.getBoundingClientRect();
    return {
      above: text.top - row.top,
      below: menu.getBoundingClientRect().bottom - bottomBorder - text.bottom,
    };
  });
  expect(spaces.above).toBeCloseTo(spaces.below);
  await menu.screenshot({ path: testInfo.outputPath('account-menu.png') });
});

test('lets users add and verify a backup email from Profile', async ({
  page,
}, testInfo) => {
  let verified = false;
  let backupEmail: string | undefined;
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    testInfo.project.name === 'mobile' ? 'dark' : 'light'
  );
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/user') {
      return route.fulfill({
        json: {
          _id: 'user',
          firstname: 'Amina',
          lastname: 'Khan',
          email: 'amina@example.test',
          roles: ['user'],
          verified,
          backupEmail,
        },
      });
    }
    if (pathname === '/auth/csrf')
      return route.fulfill({ json: { csrfToken: 'account-test' } });
    if (pathname === '/user/account/backup-email/code') {
      expect(route.request().postDataJSON()).toMatchObject({
        address: 'backup@example.test',
      });
      return route.fulfill({ json: {} });
    }
    if (pathname === '/user/account/backup-email') {
      expect(route.request().postDataJSON()).toEqual({ code: '123456' });
      backupEmail = 'backup@example.test';
      return route.fulfill({ json: {} });
    }
    return route.fulfill({ json: [] });
  });

  await page.goto('/profile', { waitUntil: 'domcontentloaded' });
  const profile = page.getByRole('main', { name: 'Profile' });
  const primaryWarning = profile.getByText('Primary email needs verification');
  const missingBackup = profile.getByText('Backup email missing');
  const pendingBackup = profile.getByText('Backup email needs verification');
  await expect(primaryWarning).toBeVisible();
  await expect(missingBackup).toBeVisible();
  await expect(
    profile.getByRole('link', { name: 'Verify your email' })
  ).toHaveAttribute('href', '/email/reverify');
  await expect(
    profile.getByRole('button', { name: 'Add a backup email' })
  ).toBeDisabled();
  await profile
    .getByRole('heading', { name: 'Account security' })
    .locator('..')
    .screenshot({
      path: testInfo.outputPath('security-warnings.png'),
      animations: 'disabled',
    });
  verified = true;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(primaryWarning).toHaveCount(0);
  await expect(
    profile.getByText(/A verified backup email is required/)
  ).toBeVisible();
  await profile.getByRole('button', { name: 'Add a backup email' }).click();
  await profile.getByLabel('Backup email address').fill('backup@example.test');
  await profile.getByLabel('Current password').fill('a strong password');
  await profile.getByRole('button', { name: 'Send verification code' }).click();
  await expect(pendingBackup).toBeVisible();
  await profile.getByLabel('Backup email code').fill('123456');
  await profile.getByRole('button', { name: 'Verify backup email' }).click();
  await expect(
    profile.getByText('backup@example.test · Verified')
  ).toBeVisible();
  await expect(missingBackup).toHaveCount(0);
  await expect(pendingBackup).toHaveCount(0);
});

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
  await page.goto('/settings-and-privacy', { waitUntil: 'domcontentloaded' });
  const main = page.getByRole('main', { name: 'Settings & Privacy' });
  await expect(
    main.getByText(
      'Deleting your account permanently removes your Muminbook data. Files hosted elsewhere are managed by those services.',
      { exact: true }
    )
  ).toBeVisible();
  await expect(
    main.getByRole('link', { name: 'Download your data first' })
  ).toBeVisible();
  const startDeletion = main.getByRole('button', {
    name: 'Start account deletion',
  });
  const startColor = await startDeletion.evaluate(
    (button) => getComputedStyle(button).backgroundColor
  );
  await main.screenshot({
    path: testInfo.outputPath('start-deletion.png'),
    animations: 'disabled',
  });
  await startDeletion.click();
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
  const confirmDeletion = main.getByRole('button', {
    name: 'Permanently delete account',
  });
  await page.mouse.move(0, 0);
  await expect(confirmDeletion).toHaveCSS('background-color', startColor);
  await confirmDeletion.click();
  await expect(
    page.getByText('Your account is closed and its data is being deleted.')
  ).toBeVisible();
});
