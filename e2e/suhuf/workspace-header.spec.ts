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

  await toggle('Toggle left tab', true);
  await expect(page.getByText('Readings', { exact: true })).toBeVisible();
  await toggle('Toggle left tab', false);
  await expect(page.getByText('Readings', { exact: true })).toBeHidden();

  await toggle('Toggle bottom tab', true);
  await expect(page.getByText('Line 1', { exact: true })).toBeVisible();
  await toggle('Toggle bottom tab', false);
  await expect(page.getByText('Line 1', { exact: true })).toBeHidden();

  await toggle('Toggle split', true);
  await expect(page.getByText('Welcome to Suhuf', { exact: true })).toHaveCount(
    2
  );
  await toggle('Toggle split', false);
  await expect(page.getByText('Welcome to Suhuf', { exact: true })).toHaveCount(
    1
  );

  await header.getByRole('img', { name: 'Muminbook Logo' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(options).toHaveCount(0);
});
