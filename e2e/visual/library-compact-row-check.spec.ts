import { expect, test } from '@playwright/test';
import { readingsApi } from '../../packages/backend/src/features/reading/seed/readingsApi';

test('library controls share a row, stay compact and search both views', async ({
  page,
}, info) => {
  const mobile = info.project.name === 'mobile';
  await page.addInitScript(() =>
    localStorage.setItem('chakra-ui-color-mode', 'dark')
  );
  const responses = {
    '/user': { _id: 'reader', name: 'Reader' },
    '/windows': [],
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/resources': [
      { _id: 'notes', name: 'Notes', type: 'folder', path: 'my-files/Notes' },
      {
        _id: 'archive',
        name: 'Archive',
        type: 'folder',
        path: 'my-files/Archive',
      },
    ],
    '/resources/is-trash-empty': true,
    '/resources/trash': [],
    '/readings': readingsApi.map((book) => ({ ...book, _id: book.uuid })),
  };
  await page.route('http://localhost:4005/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
  await page.goto('/library');
  await expect(page).toHaveURL('/library/books');
  const nav = page.getByRole('navigation', { name: 'Library views' });
  const booksTab = nav.getByRole('link', { name: 'Books' });
  const files = nav.getByRole('link', { name: 'My Files' });
  const trash = nav.getByRole('link', { name: 'Trash' });
  const folderIcon = files.locator('svg path');
  const favourites = page.getByRole('button', { name: 'Favourites' });
  const search = page.getByTestId('explorer-search-input');
  await expect(booksTab).toHaveAttribute('aria-current', 'page');
  await expect(search).toHaveAttribute('placeholder', 'Search books');
  await expect(folderIcon).toHaveCSS('fill', 'rgba(255, 255, 255, 0.7)');
  await expect(search).toHaveCSS('height', '24px');
  await expect(favourites).toHaveCSS('height', '24px');
  const bookList = page.getByTestId('explorer-list');
  await expect(bookList).toHaveCSS('padding-top', mobile ? '32px' : '48px');
  await expect(bookList).toHaveCSS('row-gap', mobile ? '56px' : '128px');
  expect(
    parseFloat(
      await favourites.evaluate((el) => getComputedStyle(el).borderRadius)
    )
  ).toBeGreaterThan(13);
  if (mobile) {
    await expect(favourites.getByText('Favourites')).toBeHidden();
    await expect(favourites.locator('svg')).toBeVisible();
  } else {
    await files.hover();
    await expect(folderIcon).toHaveCSS('fill', 'rgb(255, 255, 255)');
    await expect(favourites.getByText('Favourites')).toBeVisible();
    await expect(search).toHaveCSS('width', '224px');
    const navbarSearch = page.locator('input[placeholder="Search"]').first();
    expect((await navbarSearch.boundingBox())!.height).toBeGreaterThan(26);
    await favourites.hover();
    await expect(favourites).toHaveCSS('color', 'rgb(255, 255, 255)');
  }
  for (const width of mobile ? [320, 360, 390, 480, 767] : [1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [books, myFiles, trashBox, star, input] = await Promise.all(
      [booksTab, files, trash, favourites, search].map((widget) =>
        widget.boundingBox()
      )
    );
    expect(books!.x).toBeLessThan(myFiles!.x);
    expect(myFiles!.x + myFiles!.width).toBeLessThanOrEqual(trashBox!.x);
    expect(trashBox!.x + trashBox!.width).toBeLessThanOrEqual(star!.x);
    expect(star!.x + star!.width).toBeLessThanOrEqual(input!.x);
    expect(input!.x + input!.width).toBeLessThanOrEqual(width);
    for (const box of [books, myFiles, trashBox, star]) {
      expect(
        Math.abs(box!.y + box!.height / 2 - input!.y - input!.height / 2)
      ).toBeLessThan(1);
    }
  }
  await page.setViewportSize({ width: mobile ? 390 : 1440, height: 540 });
  const cards = page.getByTestId('explorer-reading-book');
  const navbar = (await page.getByRole('banner').boundingBox())!;
  const navbarBottom = navbar.y + navbar.height;
  expect((await nav.boundingBox())!.y).toBeCloseTo(navbarBottom, 0);
  const firstBookTop = (await cards.first().boundingBox())!.y;
  await cards.last().scrollIntoViewIfNeeded();
  expect((await cards.first().boundingBox())!.y).toBeLessThan(firstBookTop);
  expect((await nav.boundingBox())!.y).toBeCloseTo(navbarBottom, 0);
  await expect(search).toBeInViewport();

  await favourites.click();
  await expect(favourites).toHaveAttribute('aria-pressed', 'true');
  expect(await favourites.evaluate((el) => getComputedStyle(el).color)).toBe(
    await booksTab.evaluate((el) => getComputedStyle(el).color)
  );
  await search.fill('Muhammad ibn Ismail al-Bukhari');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Sahih al-Bukhari');
  await files.click();
  await expect(search).toHaveAttribute(
    'placeholder',
    'Search for files and folders'
  );
  await expect(folderIcon).toHaveCSS('fill', 'rgb(39, 166, 159)');
  await expect(page.getByTestId('explorer-add')).toBeVisible();
  await expect(search).toHaveValue('');
  await expect(favourites).toBeVisible();
  await search.fill('Notes');
  await expect(page).toHaveURL(/\/library\/my-files\?q=Notes$/);
  await expect(page.locator('[data-resource-name="Notes"]')).toBeVisible();
  await expect(page.locator('[data-resource-name="Archive"]')).toHaveCount(0);
  await booksTab.click();
  await expect(search).toHaveAttribute('placeholder', 'Search books');

  await trash.click();
  await expect(page).toHaveURL('/library/trash');
  await expect(trash).toHaveAttribute('aria-current', 'page');
});
