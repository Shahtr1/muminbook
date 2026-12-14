import { expect, test } from '@playwright/test';

test('renders Suhuf controls in the app header and applies their actions', async ({
  page,
}) => {
  await page.goto('/dashboard');
  await page.getByText('Suhuf', { exact: true }).click();
  await expect(page).toHaveURL(/\/suhuf\/[a-f0-9]{24}$/);
  const configPath = `${new URL(page.url()).pathname}/config`;

  const header = page.getByRole('banner');
  const options = header.getByRole('button', { name: 'Suhuf options' });
  await options.click();
  await expect(
    page.getByRole('dialog', { name: 'Suhuf options' })
  ).toBeVisible();
  await page.keyboard.press('Escape');

  async function toggle(name: string, pressed: boolean) {
    const button = header.getByRole('button', { name });
    const save = page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        new URL(response.url()).pathname === configPath
    );
    await button.click();
    expect((await save).ok()).toBe(true);
    await expect(button).toHaveAttribute('aria-pressed', String(pressed));
  }

  const library = page.getByRole('region', { name: 'Library sidebar' });
  await toggle('Toggle sidebar', true);
  await expect(library.getByRole('heading', { name: 'Library' })).toBeVisible();
  await toggle('Toggle sidebar', false);
  await expect(library).toBeHidden();

  await toggle('Toggle bottom panel', true);
  await expect(page.getByText('Line 1', { exact: true })).toBeVisible();
  await toggle('Toggle bottom panel', false);
  await expect(page.getByText('Line 1', { exact: true })).toBeHidden();

  await toggle('Toggle split', true);
  await expect(page.getByText('Welcome to Suhuf', { exact: true })).toHaveCount(
    2
  );
  await toggle('Toggle split', false);
  await expect(page.getByText('Welcome to Suhuf', { exact: true })).toHaveCount(
    1
  );

  const workspaceUrl = page.url();
  const renamedTitle = `Workspace ${new URL(workspaceUrl).pathname.split('/').pop()}`;
  await header.getByRole('button', { name: 'Minimize window' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(options).toHaveCount(0);

  const rename = page.getByRole('button', { name: 'Rename window' }).first();
  await rename.click();
  const title = page.getByRole('textbox', { name: 'Window title' });
  await title.fill(renamedTitle);
  await title.press('Enter');
  const windowTab = page.getByRole('button', {
    name: renamedTitle,
    exact: true,
  });
  await windowTab.click();
  await expect(page).toHaveURL(workspaceUrl);
  await expect(options).toBeVisible();

  const deletion = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      /^\/windows\/[^/]+$/.test(new URL(response.url()).pathname)
  );
  await header
    .getByRole('button', { name: 'Close window', exact: true })
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes' }).click();
  expect((await deletion).ok()).toBe(true);
  await expect(windowTab).toHaveCount(0);
});
