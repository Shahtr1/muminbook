import { expect, test } from '@playwright/test';

test('profile opens in read-only mode and saves changes from edit mode', async ({
  page,
}, testInfo) => {
  let user = {
    _id: 'account',
    firstname: 'Amina',
    lastname: 'Khan',
    email: 'amina@example.com',
    verified: true,
    dateOfBirth: '1999-04-14T00:00:00Z',
    gender: 'female',
    roles: ['user'],
  };
  const apiOrigin = 'http://localhost:4005';
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/user') return route.fulfill({ json: user });
    if (pathname === '/user/account/download')
      return route.fulfill({
        json: {
          profile: { firstname: user.firstname },
          explorer: [],
          suhuf: [],
        },
      });
    if (pathname === '/auth/csrf')
      return route.fulfill({ json: { csrfToken: 'profile-test' } });
    if (pathname === '/user/profile') {
      user = { ...user, ...route.request().postDataJSON() };
      return route.fulfill({ json: user });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto('/profile', { waitUntil: 'domcontentloaded' });
  const profile = page.getByRole('main', { name: 'Profile' });
  await expect(
    profile.getByRole('heading', { name: 'Profile', exact: true })
  ).toBeVisible();
  await expect(
    profile.getByRole('textbox', { name: 'First name' })
  ).toHaveCount(0);
  await expect(
    profile.getByText('Save a copy of your account data as a JSON file.')
  ).toBeVisible();
  await profile.screenshot({
    path: testInfo.outputPath('profile.png'),
    animations: 'disabled',
  });
  await profile.getByRole('button', { name: 'Edit', exact: true }).click();
  await profile.getByRole('textbox', { name: 'First name' }).fill('Aminah');
  await profile.getByRole('button', { name: 'Cancel' }).click();
  await expect(profile.getByText('Amina Khan')).toBeVisible();
  await profile.getByRole('button', { name: 'Edit', exact: true }).click();
  await profile.getByRole('textbox', { name: 'First name' }).fill('Aminah');
  await profile.getByRole('button', { name: 'Save' }).click();
  await expect(profile.getByText('Aminah Khan')).toBeVisible();
  const download = page.waitForEvent('download');
  await profile
    .getByRole('button', { name: 'Download account data (JSON)' })
    .click();
  expect((await download).suggestedFilename()).toBe('muminbook-data.json');
  await expect(
    profile.getByRole('textbox', { name: 'First name' })
  ).toHaveCount(0);
});
