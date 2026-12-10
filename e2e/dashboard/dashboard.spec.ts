import { test, expect } from '@playwright/test';

test(
  'authenticated user lands on dashboard',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/dashboard/);

    await expect(page).toHaveTitle('Dashboard');
  }
);
