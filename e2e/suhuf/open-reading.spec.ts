import { expect, test } from '@playwright/test';

test(
  'opens a Quran translation from the Suhuf Explorer',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByText('Suhuf', { exact: true }).click();
    await expect(page).toHaveURL(/\/suhuf\/[a-f0-9]{24}$/);

    const welcome = page
      .getByRole('group')
      .filter({ hasText: 'Browse and manage your readings and resources' });
    await welcome.getByText('Explorer', { exact: true }).click();

    const readingsFolder = page.getByRole('group').filter({
      has: page.getByText('Readings', { exact: true }),
    });
    await readingsFolder.locator('svg').first().click();
    await page.getByText('Sahih International', { exact: true }).click();

    const reader = page.getByRole('region', { name: 'Reading text' });
    await expect(reader.getByText(/In the name of Allāh/)).toBeVisible({
      timeout: 30_000,
    });
  }
);
