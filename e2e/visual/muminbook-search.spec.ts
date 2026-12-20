import { expect, test, type Page } from '@playwright/test';
import { sadaSession } from './fixtures/sada-session';

async function searchHeader(page: Page, query: string) {
  const header = page.getByRole('banner');
  const input = header.getByPlaceholder('Search Muminbook');
  await input.waitFor({ state: 'attached' });
  if (!(await input.isVisible()))
    await header.getByRole('button', { name: 'Open search' }).click();
  await input.fill(query);
  return page.getByRole('region', { name: 'Muminbook search results' });
}

test('Global name search finds a reciter in Arabic and Anaam in Sada and the window header', async ({
  page,
}, info) => {
  await sadaSession(page, {
    '/books/surahs': [
      {
        uuid: 6,
        name: 'سُورَةُ الْأَنْعَامِ',
        transliteration: 'Al-An’aam',
        meaning: 'The Cattle',
      },
    ],
    '/books/juz': [{ uuid: 30, name: 'عَمَّ', transliteration: 'Amma' }],
    '/resources/search': { matches: [], hasMore: false },
    '/suhuf/open': { suhufId: 'search-result', existing: false },
    '/suhuf/search-result': { _id: 'search-result', title: 'Al-An’aam' },
  });
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  const results = await searchHeader(page, 'العفاسي');
  await results.getByRole('button', { name: 'Mishary Rashid Alafasy' }).click();
  await expect(page).toHaveURL(/\/sada$/u);
  const browse = page.getByRole('main', { name: 'Sada' });
  await browse
    .getByPlaceholder('Search by surah', { exact: true })
    .fill('Anaam');
  await expect(
    browse.getByRole('button', { name: /Al-An'am.*Alafasy/ })
  ).toBeVisible();
  await expect(
    browse.getByRole('button', { name: /Al-Fatihah.*Alafasy/ })
  ).toBeHidden();

  await searchHeader(page, 'Juz ۳۰');
  await expect(results.getByRole('button', { name: /Juz 30/ })).toBeVisible();
  await searchHeader(page, 'Anaam');
  const surah = results.getByRole('button', { name: /Al-An’aam/ });
  await expect(surah).toBeVisible();
  await info.attach('muminbook-search-anaam', {
    body: await results.screenshot(),
    contentType: 'image/png',
  });
  const request = page.waitForRequest('**/suhuf/open');
  await surah.click();
  expect((await request).postDataJSON()).toMatchObject({
    kind: 'book',
    source: 'indopak',
    division: { divisionType: 'surah', divisionNumber: 6 },
  });
  await expect(page).toHaveURL(/\/suhuf\/search-result$/u);
});
