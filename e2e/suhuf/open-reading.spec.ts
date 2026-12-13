import { expect, test } from '@playwright/test';

test(
  'opens a Quran translation from the Suhuf Library',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByText('Suhuf', { exact: true }).click();
    await expect(page).toHaveURL(/\/suhuf\/[a-f0-9]{24}$/);

    const welcome = page.getByRole('region', { name: 'Suhuf welcome' });
    await welcome.getByRole('button', { name: 'Library' }).click();

    const library = page.getByRole('region', { name: 'Library sidebar' });
    await library.getByRole('button', { name: 'Sahih International' }).click();

    const reader = page.getByRole('region', { name: 'Book text' });
    await expect(reader.getByText(/In the name of Allāh/)).toBeVisible({
      timeout: 30_000,
    });
  }
);
