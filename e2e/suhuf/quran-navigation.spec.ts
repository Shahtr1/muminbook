import { apiMutation } from '../auth/api-mutation';
import { expect, test } from '@playwright/test';
import type { SuhufConfig } from '../../packages/suhuf/src/types';
import { readingFileKey } from '../../packages/suhuf/src/workspace/workspaceTabs';

test('restores independent surah and juz selections in split panes', async ({
  page,
}) => {
  await page.goto('/dashboard');
  const creation = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === '/suhuf'
  );
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Suhuf', exact: true })
    .click();
  const created = await creation;
  expect(created.status(), await created.text()).toBe(201);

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
        },
        readingFiles: {
          [readingFileKey('sahih')]: { sidebar: 'list', sidebarOpen: true },
          [readingFileKey('indopak')]: { sidebar: 'list', sidebarOpen: true },
        },
        panels: (['left', 'right'] as const).map((direction) => {
          const source = direction === 'left' ? 'sahih' : 'indopak';
          const id = 'book:' + source;
          return {
            active: direction === 'left',
            direction,
            fileType: 'reading',
            source,
            activeTabId: id,
            tabs: [{ id, fileType: 'reading', source }],
          };
        }),
      },
    }
  );
  expect(configured.status(), await configured.text()).toBe(200);
  await page.goto(`/suhuf/${suhufId}`);

  const leftPane = page.getByRole('region', { name: 'Left pane', exact: true });
  const rightPane = page.getByRole('region', {
    name: 'Right pane',
    exact: true,
  });
  const left = leftPane.getByRole('region', { name: 'Book text' });
  const right = rightPane.getByRole('region', { name: 'Book text' });
  const opening = left.locator('[data-reading-ayah="1"] [data-reading-text]');
  const surahStart = left.locator('[data-reading-ayah="8"]').first();
  const arabicOpening = right.locator('[data-reading-ayah="1"]').first();
  const juzStart = right.locator('[data-reading-ayah="149"]').first();
  await expect(opening).toContainText('Translation fixture for ayah 1.', {
    timeout: 15_000,
  });
  await expect(arabicOpening).toBeInViewport({ timeout: 15_000 });

  const waitForSave = (
    source: 'sahih' | 'indopak',
    divisionType: 'surah' | 'juz'
  ) =>
    page.waitForResponse((response) => {
      const request = response.request();
      if (
        request.method() !== 'PATCH' ||
        new URL(response.url()).pathname !== configPath
      )
        return false;
      const { readingFiles } = request.postDataJSON() as SuhufConfig;
      const division = readingFiles?.[readingFileKey(source)]?.division;
      return (
        division?.divisionType === divisionType && division.divisionNumber === 2
      );
    });

  const surahSaved = waitForSave('sahih', 'surah');
  await leftPane.getByText('2. Al-Baqara', { exact: true }).click();
  expect((await surahSaved).ok()).toBe(true);
  await expect(surahStart).toBeInViewport();
  await expect(arabicOpening).toBeInViewport();

  await rightPane
    .getByRole('button', { name: 'Filter Quran divisions' })
    .click();
  await page
    .getByRole('dialog', { name: 'Filter Quran divisions' })
    .getByText('Juz', { exact: true })
    .click();

  const juzSaved = waitForSave('indopak', 'juz');
  await rightPane.getByText('2. Sayaqūl', { exact: true }).click();
  const saved = await juzSaved;
  expect(saved.ok()).toBe(true);
  await expect(juzStart).toBeInViewport();
  await expect(surahStart).toBeInViewport();

  await page.reload();
  await expect(surahStart).toBeInViewport({ timeout: 15_000 });
  await expect(juzStart).toBeInViewport({ timeout: 15_000 });
});
