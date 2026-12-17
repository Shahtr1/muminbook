import { expect, test } from '@playwright/test';

const account = {
  _id: '607010acc512b81c11234567',
  firstname: 'Amina',
  lastname: 'Khan',
  email: 'amina@example.com',
  verified: true,
  accountStatus: 'active',
  accountStatusChangedAt: '2026-01-03T13:00:00Z',
  roles: ['user'],
  createdAt: '2026-01-03T12:00:00Z',
  lastSignInAt: '2026-01-03T13:30:00Z',
};

for (const colorMode of ['light', 'dark']) {
  test(`admin can search for and open an account in ${colorMode} mode`, async ({
    page,
  }, testInfo) => {
    testInfo.setTimeout(60_000);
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
            users:
              searchParams.get('search') === 'absent'
                ? []
                : searchParams.has('search') || searchParams.get('page') === '2'
                  ? [account]
                  : Array.from({ length: 25 }, (_, index) => ({
                      ...account,
                      _id: index ? `account-${index}` : account._id,
                      firstname: index ? `Reader ${index}` : account.firstname,
                    })),
            page: Number(searchParams.get('page') ?? 1),
            hasNextPage:
              !searchParams.has('search') && !searchParams.has('page'),
          },
        });
      if (pathname === `/admin/users/${account._id}`)
        return route.fulfill({ json: { ...account, sessions: [] } });
      return route.fulfill({ json: [] });
    });
    await page.goto('/admin/users', { waitUntil: 'domcontentloaded' });
    const main = page.getByRole('main', { name: 'Users', exact: true });
    const viewport = main.getByRole('region', {
      name: 'Users table scroll area',
    });
    const table = main.getByRole('table', { name: 'Users' });
    const accountHeader = table.getByRole('columnheader', { name: /Account/ });
    await expect(table.getByRole('row')).toHaveCount(26);
    await expect(
      page.getByRole('link', { name: 'Quran sync', exact: true })
    ).toHaveCount(0);
    await page.screenshot({
      path: testInfo.outputPath('users.png'),
      animations: 'disabled',
    });
    const headerTop = (await accountHeader.boundingBox())!.y;
    await viewport.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    expect(
      await viewport.evaluate((element) => element.scrollTop)
    ).toBeGreaterThan(0);
    expect((await accountHeader.boundingBox())!.y).toBeCloseTo(headerTop, 0);
    const next = main.getByRole('button', { name: 'Next' });
    await expect(next).toBeInViewport();
    await next.click();
    await expect(page).toHaveURL(/page=2/);
    await expect(main.getByText('Page 2')).toBeVisible();
    await expect(next).toBeDisabled();
    await accountHeader
      .getByRole('button', { name: 'Sort Account ascending' })
      .click();
    await expect(page).toHaveURL(/\?sort=name&direction=asc$/);
    await expect(accountHeader).toHaveAttribute('aria-sort', 'ascending');
    const columnPicker = main.getByRole('combobox', { name: 'Search column' });
    await columnPicker.selectOption('createdAt');
    const dateSearch = main.getByLabel('Search signed-up date in UTC');
    await dateSearch.fill('2026-01-03');
    await main.getByRole('button', { name: 'Apply Signed up search' }).click();
    await expect(page).toHaveURL(/searchField=createdAt/);
    await main.getByRole('button', { name: 'Clear Signed up search' }).click();
    await accountHeader
      .getByRole('button', { name: 'Search Account', exact: true })
      .click();
    const search = main.getByRole('textbox', {
      name: 'Search by name, email, or account ID',
    });
    await search.fill('absent');
    const applySearch = main.getByRole('button', {
      name: 'Apply Account search',
    });
    await applySearch.click();
    await expect(
      main.getByText('No accounts match your search.')
    ).toBeVisible();
    await search.fill('Amina');
    await applySearch.click();
    await expect(main.getByText('amina@example.com')).toBeVisible();
    const row = table.getByRole('row').filter({ hasText: 'Amina Khan' });
    for (const [index, time] of [
      [2, '12:00 PM'],
      [3, '1:30 PM'],
      [4, '1:00 PM'],
    ]) {
      const field = row.getByRole('cell').nth(Number(index));
      await expect(
        field.getByText('Jan 3, 2026', { exact: true })
      ).toBeVisible();
      await expect(
        field.getByText(`${time} UTC`, { exact: true })
      ).toBeVisible();
    }
    expect(
      await main.evaluate(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath('users-search.png'),
      animations: 'disabled',
    });
    await row.getByRole('link', { name: 'Amina Khan' }).click();
    const details = page.getByRole('main', { name: 'Account details' });
    await expect(
      details.getByRole('heading', { name: 'Amina Khan' })
    ).toBeVisible();
    await expect(details.getByText('No active sessions.')).toBeVisible();
    await expect(
      details.getByText('Jan 3, 2026, 12:00 PM', { exact: true })
    ).toBeVisible();
    await expect(
      details.getByText('Jan 3, 2026, 1:30 PM', { exact: true })
    ).toBeVisible();
    await expect(
      details.getByText('Jan 3, 2026, 1:00 PM', { exact: true })
    ).toBeVisible();
    await details.screenshot({
      path: testInfo.outputPath('account-details.png'),
      animations: 'disabled',
    });
    await details.getByRole('button', { name: 'Suspend account' }).click();
    const reason = details.getByRole('textbox', { name: 'Reason' });
    const controls = details
      .getByRole('heading', { name: 'Account status controls' })
      .locator('..');
    const panelBackground = await controls.evaluate(
      (element) => getComputedStyle(element).backgroundColor
    );
    await expect(reason).not.toHaveCSS('background-color', panelBackground);
    await expect(reason).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(reason).toHaveCSS('border-top-width', '1px');
    await expect(reason).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    await controls.screenshot({
      path: testInfo.outputPath('suspend-account.png'),
      animations: 'disabled',
    });
    await reason.fill('Test suspension reason');
    await expect(reason).toHaveValue('Test suspension reason');
    await details.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(reason).toHaveCount(0);
    await details.getByRole('link', { name: 'Back to users' }).click();
    await page
      .getByRole('button', { name: 'Search Account', exact: true })
      .click();
    await expect(search).toHaveValue('Amina');
  });
}
