import { apiMutation } from '../auth/api-mutation';
import { expect, test } from '@playwright/test';

test('restores independent surah and juz selections in split panes', async ({
  page,
}) => {
  await page.goto('/dashboard');
  const creation = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === '/suhuf'
  );
  await page.getByText('Suhuf', { exact: true }).click();
  const created = await creation;
  expect(created.ok()).toBe(true);

  const { suhufId } = await created.json();
  const configPath = `/suhuf/${suhufId}/config`;
  const configured = await apiMutation(
    page.request,
    'PATCH',
    new URL(configPath, created.url()).href,
    {
      data: {
        layout: {
          isSplit: true,
          splitRatio: [50, 50],
          reading: ['left', 'right'].map((direction) => ({
            direction,
            sidebar: 'list',
            sidebarOpen: true,
          })),
        },
        panels: ['left', 'right'].map((direction) => ({
          active: direction === 'left',
          direction,
          fileType: 'reading',
          source: 'sahih',
        })),
      },
    }
  );
  expect(configured.ok()).toBe(true);
  await page.goto(`/suhuf/${suhufId}`);

  const readers = page.getByRole('region', { name: 'Reading text' });
  const left = readers.nth(0);
  const right = readers.nth(1);
  const opening = /In the name of Allāh/;
  const surahStart = /Alif, Lām, Meem/;
  const juzStart = /The foolish among the people will say/;
  await expect(left.getByText(opening)).toBeVisible();
  await expect(right.getByText(opening)).toBeVisible();

  const waitForSave = () =>
    page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        new URL(response.url()).pathname === configPath
    );

  const surahSaved = waitForSave();
  await page.getByText('2. Al-Baqara', { exact: true }).first().click();
  expect((await surahSaved).ok()).toBe(true);
  await expect(left.getByText(surahStart)).toBeVisible();
  await expect(right.getByText(opening)).toBeVisible();

  await page
    .getByRole('button', { name: 'Filter Quran divisions' })
    .nth(1)
    .click();
  await page.getByText('Juz', { exact: true }).click();

  const juzSaved = waitForSave();
  await page.getByText('2. Sayaqūl', { exact: true }).click();
  const saved = await juzSaved;
  expect(saved.ok()).toBe(true);
  await expect(right.getByText(juzStart)).toBeVisible();
  await expect(left.getByText(surahStart)).toBeVisible();

  await page.reload();
  await expect(left.getByText(surahStart)).toBeVisible();
  await expect(right.getByText(juzStart)).toBeVisible();
});
