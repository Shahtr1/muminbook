import { expect, test } from '@playwright/test';

const account = {
  _id: '607010acc512b81c11234567',
  firstname: 'Amina',
  lastname: 'Khan',
  email: 'amina@example.com',
  verified: true,
  accountStatus: 'active',
  roles: ['user'],
  createdAt: '2026-01-03T12:00:00Z',
};

for (const colorMode of ['light', 'dark']) {
  test(`admin can search for and open an account in ${colorMode} mode`, async ({
    page,
  }, testInfo) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      colorMode
    );
    await page.route('https://fonts.googleapis.com/**', (route) =>
      route.abort()
    );
    const apiOrigin = 'http://localhost:4005';
    await page.route('**/backend-hosting.json', (route) =>
      route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
    );
    await page.route(`${apiOrigin}/**`, (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      if (pathname === '/user')
        return route.fulfill({ json: { ...account, roles: ['admin'] } });
      if (pathname === '/admin/users')
        return route.fulfill({
          json: {
            users: searchParams.get('search') === 'absent' ? [] : [account],
            page: 1,
            hasNextPage: false,
          },
        });
      if (pathname === `/admin/users/${account._id}`)
        return route.fulfill({ json: { ...account, sessions: [] } });
      return route.fulfill({ json: [] });
    });
    await page.goto('/admin/users');
    const main = page.getByRole('main', { name: 'Users', exact: true });
    const search = main.getByRole('textbox', {
      name: 'Search by name, email, or account ID',
    });
    await search.fill('absent');
    await main.getByRole('button', { name: 'Search' }).click();
    await expect(
      main.getByText('No accounts match your search.')
    ).toBeVisible();
    await search.fill('Amina');
    await main.getByRole('button', { name: 'Search' }).click();
    await expect(main.getByText('amina@example.com')).toBeVisible();
    expect(
      await main.evaluate(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    ).toBe(true);
    await main.screenshot({
      path: testInfo.outputPath('users.png'),
      animations: 'disabled',
    });
    await main.getByRole('link', { name: /Amina Khan/ }).click();
    const details = page.getByRole('main', { name: 'Account details' });
    await expect(
      details.getByRole('heading', { name: 'Amina Khan' })
    ).toBeVisible();
    await expect(details.getByText('No active sessions.')).toBeVisible();
    await details.getByRole('link', { name: 'Back to users' }).click();
    await expect(search).toHaveValue('Amina');
  });
}
