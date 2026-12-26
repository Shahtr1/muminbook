import { expect, test } from '@playwright/test';
import { booksCatalog } from '../../packages/backend/src/features/books/seed/booksCatalog';

test('Android Library shows book covers and fills the favourite star', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.assign(window, { CapacitorCustomPlatform: { name: 'android' } });
  });
  const responses: Record<string, unknown> = {
    '/user': { _id: 'reader', name: 'Reader' },
    '/windows': [],
    '/books': booksCatalog.map((book) => ({ ...book, _id: book.uuid })),
    '/books/favourites': [],
    '/auth/csrf': { csrfToken: 'library-test-token' },
  };
  await page.route('http://localhost:4005/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/books/favourites' && route.request().method() === 'PATCH') {
      const { source, saved } = route.request().postDataJSON();
      responses[path] = saved ? [source] : [];
    }
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
  await page.goto('/library/books', { waitUntil: 'domcontentloaded' });
  const cards = page.getByTestId('explorer-reading-book');
  const covers = cards.locator('img');
  await expect(covers).toHaveCount(booksCatalog.length);
  await expect
    .poll(() =>
      covers.evaluateAll((images) =>
        images.every(
          (image) =>
            image instanceof HTMLImageElement &&
            image.complete &&
            image.naturalWidth > 0
        )
      )
    )
    .toBe(true);
  const card = cards.first();
  const actions = card.getByRole('group', { name: /Actions for/ });
  await expect(actions.locator('..')).toHaveCSS('position', 'absolute');
  const description = card.getByRole('region', { name: /description/ });
  await expect(description).toHaveCSS('overflow-y', 'auto');
  const favourite = card.getByRole('button', {
    name: 'Favourite',
    exact: true,
  });
  const star = favourite.locator('svg');
  await expect(star).toHaveCSS('fill', 'none');
  await expect(star).toHaveCSS('width', '17px');
  const color = await star.evaluate((icon) => getComputedStyle(icon).color);
  await favourite.click();
  const saved = card.getByRole('button', {
    name: 'Remove favourite',
    exact: true,
  });
  await expect(saved).toHaveAttribute('aria-pressed', 'true');
  await expect(saved.locator('svg')).toHaveCSS('fill', color);
  await expect(saved.locator('[data-action-checked]')).toHaveCount(0);
  await saved.click();
  await expect(star).toHaveCSS('fill', 'none');
});

test('Books and My Files controls fit and search their own views', async ({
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
    '/books': booksCatalog.map((book) => ({ ...book, _id: book.uuid })),
    '/books/favourites': ['indopak', 'sahih-bukhari'],
  };
  await page.route('http://localhost:4005/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
  await page.goto('/library', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL('/library/books');
  const nav = page.getByRole('navigation', { name: 'Library views' });
  const booksTab = nav.getByRole('link', { name: 'Books' });
  const files = nav.getByRole('link', { name: 'My Files' });
  const trash = nav.getByRole('link', { name: 'Trash' });
  const folderIcon = files.locator('svg path');
  const favourites = page.getByRole('button', { name: 'Favourites' });
  const filterStar = favourites.locator('svg');
  const search = page.getByTestId('explorer-search-input');
  await expect(booksTab).toHaveAttribute('aria-current', 'page');
  await expect(search).toHaveAttribute('placeholder', 'Search books');
  await expect(folderIcon).toHaveCSS('fill', 'rgba(255, 255, 255, 0.7)');
  await expect(search).toHaveCSS('height', '24px');
  await expect(favourites).toHaveCSS('height', '24px');
  await expect(filterStar).toHaveCSS(
    'color',
    await favourites.evaluate((element) => getComputedStyle(element).color)
  );
  await expect(favourites.locator('svg')).toHaveCSS(
    'width',
    mobile ? '16px' : '14px'
  );
  const bookList = page.getByTestId('explorer-list');
  await expect(bookList).toHaveCSS('padding-top', mobile ? '32px' : '48px');
  await expect(bookList).toHaveCSS('row-gap', mobile ? '24px' : '56px');
  await expect(favourites).toHaveCSS('border-top-width', '0px');
  if (mobile) {
    await expect(favourites.getByText('Favourites')).toBeHidden();
    await expect(favourites.locator('svg')).toBeVisible();
  } else {
    await files.hover();
    await expect(folderIcon).toHaveCSS('fill', 'rgb(255, 255, 255)');
    await expect(favourites.getByText('Favourites')).toBeVisible();
    await expect(search).toHaveCSS('width', '224px');
    const navbarSearch = page
      .getByRole('banner')
      .getByPlaceholder('Search Muminbook');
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
  await expect(cards).toHaveCount(2);
  expect(await favourites.evaluate((el) => getComputedStyle(el).color)).toBe(
    await booksTab.evaluate((el) => getComputedStyle(el).color)
  );
  await search.fill('Muhammad ibn Ismail al-Bukhari');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Sahih al-Bukhari');
  if (mobile) {
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'Close search' }).tap();
    await expect(nav).toBeVisible();
  }
  await files.click();
  await expect(search).toHaveAttribute('placeholder', 'Search My Files');
  await expect(search).toHaveValue('');
  const sidebar = page.getByRole('navigation', { name: 'Explorer navigation' });
  const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
  const newButton = page.getByRole('button', { name: 'New' });
  const commands = page.getByLabel('Explorer commands');
  const sortButton = commands.getByRole('button', {
    name: 'Sort',
    exact: true,
  });
  const viewButton = commands.getByRole('button', {
    name: 'View',
    exact: true,
  });
  const filterButton = commands.getByRole('button', {
    name: 'Filter',
    exact: true,
  });
  const location = page.getByRole('navigation', { name: 'Location' });
  await expect(commands.getByRole('button')).toHaveCount(mobile ? 5 : 6);
  await expect(filterButton).toBeDisabled();
  for (const width of mobile ? [320, 360, 390, 480, 767] : [1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [locationBox, searchBox, toggleBox, newBox] = await Promise.all(
      [location, search, toggle, newButton].map((control) =>
        control.boundingBox()
      )
    );
    expect(locationBox!.x + locationBox!.width).toBeLessThanOrEqual(
      searchBox!.x
    );
    expect(searchBox!.x + searchBox!.width).toBeLessThanOrEqual(width);
    expect(toggleBox!.x + toggleBox!.width).toBeLessThanOrEqual(newBox!.x);
    expect(toggleBox!.y + toggleBox!.height / 2).toBeCloseTo(
      newBox!.y + newBox!.height / 2,
      0
    );
    let previousRight = newBox!.x + newBox!.width;
    for (const control of [sortButton, viewButton, filterButton]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const box = (await control.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(previousRight);
      expect(box.y + box.height / 2).toBeCloseTo(
        newBox!.y + newBox!.height / 2,
        0
      );
      previousRight = box.x + box.width;
    }
  }
  await search.fill('Notes');
  await expect(page).toHaveURL(/\/library\/my-files\?q=Notes$/);
  await expect(page.locator('[data-resource-name="Notes"]')).toBeVisible();
  await expect(page.locator('[data-resource-name="Archive"]')).toHaveCount(0);
  if (mobile) {
    await expect(sidebar).toBeHidden();
    await toggle.click();
  }
  await sidebar.getByRole('link', { name: 'Books' }).click();
  await expect(search).toHaveAttribute('placeholder', 'Search books');

  await trash.click();
  await expect(page).toHaveURL('/library/trash');
  if (mobile) await toggle.click();
  await expect(
    sidebar.getByRole('link', { name: 'Recycle Bin' })
  ).toHaveAttribute('aria-current', 'page');
});
