import { apiMutation } from '../auth/api-mutation';
import { expect, test } from '@playwright/test';
import type { SuhufConfig } from '../../packages/suhuf/src/types';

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

  const leftPane = page.getByRole('region', { name: 'Left pane', exact: true });
  const rightPane = page.getByRole('region', {
    name: 'Right pane',
    exact: true,
  });
  const left = leftPane.getByRole('region', { name: 'Book text' });
  const right = rightPane.getByRole('region', { name: 'Book text' });
  const opening = /In the name of Allāh/;
  const surahStart = /Alif, Lām, Meem/;
  const juzStart = /The foolish among the people will say/;
  await expect(left.getByText(opening)).toBeVisible();
  await expect(right.getByText(opening)).toBeVisible();

  const waitForSave = (
    direction: 'left' | 'right',
    divisionType: 'surah' | 'juz'
  ) =>
    page.waitForResponse((response) => {
      const request = response.request();
      if (
        request.method() !== 'PATCH' ||
        new URL(response.url()).pathname !== configPath
      )
        return false;
      const { panels } = request.postDataJSON() as SuhufConfig;
      return (
        panels?.some(
          (panel) =>
            panel.direction === direction &&
            panel.division?.divisionType === divisionType &&
            panel.division.divisionNumber === 2
        ) ?? false
      );
    });

  const surahSaved = waitForSave('left', 'surah');
  await leftPane.getByText('2. Al-Baqara', { exact: true }).click();
  expect((await surahSaved).ok()).toBe(true);
  await expect(left.getByText(surahStart)).toBeVisible();
  await expect(right.getByText(opening)).toBeVisible();

  await rightPane
    .getByRole('button', { name: 'Filter Quran divisions' })
    .click();
  await page
    .getByRole('dialog', { name: 'Filter Quran divisions' })
    .getByText('Juz', { exact: true })
    .click();

  const juzSaved = waitForSave('right', 'juz');
  await rightPane.getByText('2. Sayaqūl', { exact: true }).click();
  const saved = await juzSaved;
  expect(saved.ok()).toBe(true);
  await expect(right.getByText(juzStart)).toBeVisible();
  await expect(left.getByText(surahStart)).toBeVisible();

  await page.reload();
  await expect(left.getByText(surahStart)).toBeVisible();
  await expect(right.getByText(juzStart)).toBeVisible();
});
