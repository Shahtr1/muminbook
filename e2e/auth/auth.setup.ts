import { test as setup, expect } from '@playwright/test';

setup('authenticate admin', async ({ page }) => {
  await page.goto('/login');

  await page.getByPlaceholder('Email address').fill('admin.e2e@muminbook.com');

  await page.getByPlaceholder('Password').fill('E2ETestPassword123!');

  const [response] = await Promise.all([
    page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        new URL(response.url()).pathname === '/auth/login'
    ),
    page.getByRole('button', { name: /sign in/i }).click(),
  ]);

  expect(response.status()).toBe(200);

  await expect(page).toHaveURL('/dashboard');
  await expect(
    page.getByRole('main').getByRole('heading', {
      level: 1,
      name: /^As-salamu alaykum\b/,
    })
  ).toBeVisible();

  await page.context().storageState({
    path: 'e2e/.auth/admin.json',
  });
});
