import { expect, test, type Page } from '@playwright/test';

const studioPath = '/admin/ui-studio';
const title = 'Muminbook UI Studio';

test('Offline Suhuf opens downloaded books through the tab popover', async ({
  page,
}) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Search the studio').fill('Offline Suhuf');
  const tabs = page.getByRole('tablist', { name: 'Book tabs' });
  const close = page.getByRole('button', { name: 'Close book', exact: true });
  await expect(
    tabs.getByRole('tab', { name: 'Arabic Quran', selected: true })
  ).toBeVisible();
  await expect(close).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open a saved book' })
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'More book tabs' }).click();
  await page
    .getByRole('button', { name: 'Ibn Kathir — Abridged', exact: true })
    .click();
  await expect(
    tabs.getByRole('tab', { name: 'Ibn Kathir — Abridged', selected: true })
  ).toBeVisible();
  await expect(close).toHaveCount(0);
});

test('data table preview can sort, search and turn pagination off', async ({
  page,
}) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Search the studio').fill('Data table');
  const table = page.getByRole('table', { name: 'Sample books' });
  await expect(table.getByRole('row')).toHaveCount(6);
  const pagination = page.getByRole('navigation', { name: 'Pagination' });
  await pagination.getByRole('button', { name: 'Next' }).click();
  await expect(pagination.getByText('Page 2')).toBeVisible();
  await page.getByRole('button', { name: 'Pagination', exact: true }).click();
  await expect(pagination).toHaveCount(0);
  await expect(table).toHaveAttribute('aria-rowcount', '11');
  await table.getByRole('button', { name: 'Sort Book descending' }).click();
  await expect(
    table.getByRole('columnheader', { name: /Book/ })
  ).toHaveAttribute('aria-sort', 'descending');
  await expect(table.getByRole('row').nth(1)).toContainText('Translations');
  const scrollArea = page.getByRole('region', {
    name: 'Sample book table scroll area',
  });
  await scrollArea.press('End');
  await expect(
    table.getByRole('row', { name: /Arabic Grammar/ })
  ).toBeInViewport();
  await table.getByRole('button', { name: 'Search Book', exact: true }).click();
  await page.getByRole('textbox', { name: 'Filter Book' }).fill('Quran');
  await page.getByRole('button', { name: 'Apply Book search' }).click();
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(table.getByRole('row').nth(1)).toContainText('Quran Vocabulary');
});

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
});

async function mockSession(page: Page, roles: string[] | null) {
  const apiOrigin = 'http://localhost:4005';
  const responses: Record<string, unknown> = {
    '/auth/csrf': { csrfToken: 'studio-test-token' },
    '/windows': [],
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/books': [],
  };
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: false } })
  );
  await page.route(`${apiOrigin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/user') {
      return roles
        ? route.fulfill({
            json: {
              _id: 'reader',
              firstname: 'Studio',
              lastname: 'Reader',
              roles,
            },
          })
        : route.fulfill({
            status: 401,
            json: { errorCode: 'InvalidAccessToken' },
          });
    }
    if (path === '/auth/refresh' && !roles)
      return route.fulfill({ status: 401, json: {} });
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
}

async function expectStudioFits(page: Page, category = 'Components') {
  const studio = page.getByRole('main', { name: title });
  await expect(studio).toBeVisible();
  expect(
    await studio.evaluate(
      (element) => element.scrollWidth <= element.clientWidth + 1
    )
  ).toBe(true);
  await expect(
    studio
      .getByRole('tablist', { name: 'UI Studio categories' })
      .getByRole('tab', { name: category, selected: true })
  ).toBeInViewport();
}

function appearanceToggle(page: Page) {
  return page
    .getByRole('banner')
    .getByRole('button', { name: 'Toggle Dark Mode' });
}

test('UI Studio scroll fade follows overflow in both directions', async ({
  page,
}) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath);
  await page.getByPlaceholder('Search the studio').fill('Scroll fade');
  const viewport = page.getByLabel('Scrollable study schedule');
  await expect(viewport).toHaveAttribute('data-scroll-fade', 'bottom right');
  await viewport.evaluate((element) => {
    element.scrollTo(element.scrollWidth, element.scrollHeight);
  });
  await expect(viewport).toHaveAttribute('data-scroll-fade', 'top left');
  await expect(viewport).toHaveCSS('mask-composite', /intersect/);
  await viewport.evaluate((element) => {
    element.scrollTo(0, 0);
  });
  await expect(viewport).toHaveAttribute('data-scroll-fade', 'bottom right');
});

test('UI Studio previews the Android prayer tile', async ({ page }) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Search the studio').fill('Adhan Time');
  const preview = page.getByRole('link', {
    name: 'Prayer times',
  });
  await expect(page.getByText('4:15 PM', { exact: false })).toBeVisible();
  const shortcuts = page.getByRole('navigation', { name: 'Available offline' });
  await expect(
    shortcuts.getByRole('link', { name: 'Adhan time', exact: true })
  ).toBeVisible();
  await expect(
    shortcuts.getByRole('link', { name: 'Sada downloads', exact: true })
  ).toBeVisible();
  await preview.click();
  await expect(
    page.getByText('Opened the sample prayer schedule.')
  ).toBeVisible();
});

for (const mode of ['light', 'dark'] as const) {
  test(`UI Studio loading fills the admin content in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    const studioModule = Promise.withResolvers<void>();
    await page.route(/\/ui-studio\/UiStudio\.tsx(?:\?.*)?$/, async (route) => {
      await studioModule.promise;
      await route.continue();
    });

    await page.goto('/admin/superboard');
    try {
      await page.getByRole('link', { name: 'UI Studio' }).click();
      const content = page.getByRole('region', { name: 'Admin content' });
      const loader = content.getByRole('status', { name: 'Loading UI Studio' });
      await expect(loader).toBeVisible();
      const available = await content.evaluate((element) => {
        const { paddingTop, paddingBottom, paddingLeft, paddingRight } =
          getComputedStyle(element);
        return {
          height:
            element.clientHeight -
            parseFloat(paddingTop) -
            parseFloat(paddingBottom),
          width:
            element.clientWidth -
            parseFloat(paddingLeft) -
            parseFloat(paddingRight),
        };
      });
      const area = (await loader.boundingBox())!;
      expect(area.height).toBeCloseTo(available.height, 0);
      expect(area.width).toBeCloseTo(available.width, 0);
      const mark = (await loader
        .getByRole('img', { name: 'Muminbook Logo' })
        .boundingBox())!;
      expect(mark.x + mark.width / 2).toBeCloseTo(area.x + area.width / 2, 0);
      expect(mark.y + mark.height / 2).toBeCloseTo(area.y + area.height / 2, 0);
      await content.screenshot({
        path: testInfo.outputPath('ui-studio-loading.png'),
        animations: 'disabled',
      });
    } finally {
      studioModule.resolve();
    }
    await expectStudioFits(page);
  });

  test(`image loading comparison in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (colorMode) => localStorage.setItem('chakra-ui-color-mode', colorMode),
      mode
    );
    await page.goto(studioPath);
    await page.getByPlaceholder('Search the studio').fill('ProgressiveImage');
    const demo = page
      .getByRole('article')
      .filter({ hasText: 'ProgressiveImage' });
    await expect(
      demo.getByRole('button', { name: 'Replay slow load' })
    ).toBeVisible();
    for (const name of ['Muminbook', 'Android', 'Suhuf']) {
      const label = demo.getByText(name, { exact: true });
      await expect(label).toBeVisible();
      const mark = label.locator('..').locator('img');
      await expect(mark).toBeVisible();
      await expect
        .poll(() =>
          mark.evaluate((image: HTMLImageElement) => image.naturalWidth)
        )
        .toBeGreaterThan(0);
    }
    await page.evaluate(() => document.fonts.ready);
    await demo.screenshot({
      path: testInfo.outputPath('comparison-pending.png'),
    });

    await demo.getByRole('button', { name: 'Replay slow load' }).click();
    const covers = demo.getByRole('img', { name: 'Quran cover' });
    await expect(covers).toHaveCount(1);
    await expect(covers.first()).toHaveCSS('opacity', '1');
    await demo.screenshot({
      path: testInfo.outputPath('comparison-preloaded.png'),
    });
    await expect(covers).toHaveCount(2);
    await expect
      .poll(() =>
        covers
          .first()
          .evaluate((cover) => (cover as HTMLImageElement).naturalWidth)
      )
      .toBeGreaterThan(0);
    await demo.screenshot({
      path: testInfo.outputPath('comparison-ready.png'),
    });
  });
}

for (const mode of ['light', 'dark'] as const) {
  for (const viewport of ['desktop', 'mobile'] as const) {
    test(`Suhuf quotations remain usable in ${mode} mode on ${viewport}`, async ({
      page,
    }, testInfo) => {
      await mockSession(page, ['admin']);
      await page.setViewportSize(
        viewport === 'mobile'
          ? { width: 390, height: 844 }
          : { width: 1280, height: 800 }
      );
      await page.addInitScript(
        (colorMode) => localStorage.setItem('chakra-ui-color-mode', colorMode),
        mode
      );
      await page.goto(studioPath);
      await page.getByRole('tab', { name: 'Patterns', exact: true }).click();
      await page
        .getByPlaceholder('Search the studio')
        .fill('Suhuf document editor');
      const editorPreview = page.getByRole('article').filter({
        has: page.getByRole('heading', {
          name: 'Suhuf document editor',
          exact: true,
        }),
      });
      const edited = editorPreview.getByRole('button', {
        name: 'Edited quotation',
      });
      await expect(edited).toBeVisible();
      await edited.click();
      const compare = page.getByRole('dialog', { name: 'Compare quotation' });
      await expect(compare).toContainText('Original wording');
      await expect(compare).toContainText('Current wording');
      await expect(compare).not.toContainText('Edition:');
      await expect(compare).not.toContainText('Saheeh International');
      await expect(compare).toContainText(
        'Guidance comes from the source text.'
      );
      await compare.screenshot({
        path: testInfo.outputPath('quotation-comparison.png'),
      });
      const original = compare.locator('[aria-label="Original wording"]');
      const current = compare.locator('[aria-label="Current wording"]');
      const initial = await original.boundingBox();
      const currentBox = await current.boundingBox();
      expect(initial).not.toBeNull();
      expect(currentBox).not.toBeNull();
      expect(Math.abs(initial!.height - currentBox!.height)).toBeLessThan(1);
      const divider = compare.getByRole('separator', {
        name: 'Resize quotation comparison',
      });
      await divider.focus();
      await page.keyboard.press('ArrowRight');
      await expect(divider).toHaveAttribute('aria-valuenow', '55');
      await expect
        .poll(async () => (await original.boundingBox())!.width)
        .toBeGreaterThan(initial!.width);
      await compare.getByRole('button', { name: 'Restore original' }).click();
      await expect(edited).toHaveCount(0);
      await expect(
        editorPreview.getByRole('button', {
          name: 'Open source: Saheeh International · 1:1',
        })
      ).toBeVisible();
      expect(
        await editorPreview
          .locator('blockquote[data-document-quotation]')
          .evaluate(
            (element) => element.getBoundingClientRect().right <= innerWidth + 1
          )
      ).toBe(true);
    });
  }

  test(`Suhuf popover sizes and arrow are available in UI Studio in ${mode} mode`, async ({
    page,
  }) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto(studioPath);
    await page.getByRole('tab', { name: 'Patterns', exact: true }).click();
    for (const [label, width, arrow] of [
      ['Small', '120px', false],
      ['Medium', '176px', false],
      ['Large with arrow', '250px', true],
    ] as const) {
      const trigger = page.getByRole('button', { name: label, exact: true });
      await trigger.press('Enter');
      const popover = page.getByRole('dialog', {
        name: `${label} Suhuf popover`,
      });
      await expect(popover).toBeVisible();
      await expect(popover).toHaveCSS('width', width);
      await expect(popover).toHaveCSS('border-top-width', '1px');
      await expect(popover).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
      );
      await expect(popover.locator('[data-part="arrow"]')).toHaveCount(
        arrow ? 1 : 0
      );
      if (arrow)
        await expect(popover).toHaveScreenshot(
          `ui-studio-suhuf-popover-${mode}.png`
        );
      await page.keyboard.press('Escape');
      await expect(popover).toBeHidden();
      await expect(trigger).toBeFocused();
    }
    await page.getByRole('button', { name: 'Open Suhuf file dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'New file' });
    await expect(dialog).toHaveCSS(
      'background-color',
      mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
    );
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test(`popover dismissal follows the input method in ${mode} mode`, async ({
    page,
    hasTouch,
  }) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto(studioPath);
    await page.getByRole('tab', { name: 'Patterns', exact: true }).click();

    const trigger = page.getByRole('button', { name: 'Open popover' });
    const tip = page.getByRole('dialog', { name: 'Study tip' });
    await (hasTouch ? trigger.tap() : trigger.click());
    await expect(tip).toBeVisible();
    const dismiss = tip.getByRole('button', { name: 'Close' });
    await (hasTouch ? dismiss.tap() : dismiss.click());
    await expect(tip).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'none');

    await (hasTouch ? trigger.tap() : trigger.click());
    await expect(tip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'none');

    await trigger.press('Enter');
    await expect(tip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'solid');
    await expect(trigger).toHaveCSS(
      'outline-color',
      mode === 'dark' ? 'rgb(106, 226, 217)' : 'rgb(30, 133, 127)'
    );
  });

  test(`UI Studio layout in ${mode} mode`, async ({ page }) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto('/admin/superboard');
    await page.getByRole('link', { name: 'UI Studio' }).press('Enter');
    await expect(page).toHaveURL(studioPath);
    await expectStudioFits(page);
    await page.getByRole('link', { name: 'UI Studio' }).blur();
    await page.evaluate(() => document.fonts.ready);
    const modesPreview = page.locator('.sada-modes-preview');
    await expect(modesPreview).toBeVisible();
    await expect
      .poll(() =>
        modesPreview.evaluate((element) => {
          const panel = element.getBoundingClientRect();
          return Array.from(
            element.querySelectorAll(
              'button, input:not([hidden]), [role="slider"]'
            )
          ).every((control) => {
            const bounds = control.getBoundingClientRect();
            return bounds.left >= panel.left && bounds.right <= panel.right;
          });
        })
      )
      .toBe(true);
    await expect(page).toHaveScreenshot(`ui-studio-${mode}.png`);

    await page.getByRole('tab', { name: 'Forms', exact: true }).click();
    await expectStudioFits(page, 'Forms');
    await expect(page).toHaveScreenshot(`ui-studio-forms-${mode}.png`);
    const radioCard = page.getByRole('radio', { name: 'Grid', exact: true });
    await page.getByText('Grid', { exact: true }).click();
    await expect(radioCard).toBeChecked();
    const slider = page.getByRole('slider', { name: 'Reading progress' });
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', '41');

    await page.getByRole('tab', { name: 'Patterns', exact: true }).click();
    await page.getByRole('button', { name: 'Open confirmation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Save the sample note?' });
    const body = dialog.getByText(
      'This example records your choice in UI Studio.',
      {
        exact: true,
      }
    );
    await expect(body).toBeVisible();
    const gapDifference = await body.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const text = range.getBoundingClientRect();
      const bounds = element.getBoundingClientRect();
      return Math.abs(text.top - bounds.top - (bounds.bottom - text.bottom));
    });
    expect(gapDifference).toBeLessThanOrEqual(1);
    await expect(dialog).toHaveScreenshot(`ui-studio-confirmation-${mode}.png`);
  });
}

test('Admin navigation stays visible while Studio content scrolls', async ({
  page,
}, testInfo) => {
  await mockSession(page, ['admin']);
  await page.route('http://localhost:4005/windows', (route) =>
    route.fulfill({
      json: [
        {
          _id: 'window',
          type: 'Suhuf',
          typeId: { _id: 'study', title: 'Study' },
        },
      ],
    })
  );
  await page.route('http://localhost:4005/windows/sada', (route) =>
    route.fulfill({ json: { open: false } })
  );
  await page.goto(studioPath);
  const sidebar = page.getByRole('complementary', { name: 'Admin navigation' });
  const pane = page.getByRole('region', { name: 'Admin content' });
  const heading = pane.getByRole('heading', { name: title });
  const categories = pane.getByRole('tablist', {
    name: 'UI Studio categories',
  });
  await expect(heading).toBeVisible();
  const tabs = page.getByRole('navigation', { name: 'Open windows' });
  await expect(tabs).toBeVisible();
  const initial = (await sidebar.boundingBox())!;
  const header = (await page.getByRole('banner').boundingBox())!;
  const tabBar = (await tabs.boundingBox())!;
  const desktop = testInfo.project.name === 'desktop';

  const expectSeparatePanes = async () => {
    const navigation = (await sidebar.boundingBox())!;
    const content = (await pane.boundingBox())!;
    if (desktop)
      expect(content.x).toBeGreaterThanOrEqual(
        navigation.x + navigation.width - 1
      );
    else
      expect(content.y).toBeGreaterThanOrEqual(
        navigation.y + navigation.height - 1
      );
    expect(
      await pane.evaluate(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    ).toBe(true);
  };

  await expectSeparatePanes();
  await pane.getByRole('tab', { name: 'Colors', exact: true }).click();
  await pane.evaluate((element) => {
    element.scrollTop = 600;
  });
  await expect
    .poll(() => pane.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  await expect(heading).not.toBeInViewport();
  await expect(categories).toBeInViewport();
  await expect
    .poll(async () =>
      Math.abs(
        (await categories.boundingBox())!.y - (await pane.boundingBox())!.y
      )
    )
    .toBeLessThanOrEqual(1);
  expect((await sidebar.boundingBox())?.y).toBe(initial.y);
  expect(
    (await pane.boundingBox())!.y + (await pane.boundingBox())!.height
  ).toBeLessThanOrEqual(tabBar.y + 1);
  expect(await page.getByRole('banner').boundingBox()).toEqual(header);
  expect(await tabs.boundingBox()).toEqual(tabBar);
  await expect(
    sidebar.getByRole('link', { name: 'UI Studio' })
  ).toBeInViewport();

  if (desktop) {
    await sidebar.getByRole('button', { name: 'Collapse sidebar' }).click();
    expect((await sidebar.boundingBox())!.width).toBeLessThan(initial.width);
    await expectSeparatePanes();
    await sidebar.getByRole('button', { name: 'Expand sidebar' }).click();
    expect((await sidebar.boundingBox())!.width).toBe(initial.width);
    expect((await sidebar.boundingBox())?.y).toBe(initial.y);
    await expectSeparatePanes();

    await page.setViewportSize({ width: 480, height: 800 });
    await sidebar.getByRole('button', { name: 'Expand sidebar' }).click();
    await expectSeparatePanes();
    await pane.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect(heading).toBeInViewport({ ratio: 1 });
  }
});

test('UI Studio works at tablet width and switches themes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await mockSession(page, ['admin']);
  await page.goto(studioPath);
  await expectStudioFits(page);
  const theme = appearanceToggle(page);
  await expect(
    page.getByRole('button', { name: 'Toggle Dark Mode' })
  ).toHaveCount(1);
  await theme.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await theme.click();
  await expect(page.locator('html')).toHaveClass(/light/);
});

test('Icon previews use the selected theme color', async ({
  page,
}, testInfo) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath);
  await page.getByRole('tab', { name: 'Icons', exact: true }).click();
  const theme = appearanceToggle(page);
  const gallery = page.getByRole('tabpanel', { name: 'Icons' });
  const tile = (name: string) =>
    gallery.locator('figure').filter({ hasText: new RegExp(`^${name}$`) });
  const foreground = (name: string, selector: string) =>
    tile(name).locator(selector).first();

  for (const [mode, color] of [
    ['Dark', 'rgb(255, 255, 255)'],
    ['Light', 'rgb(52, 54, 55)'],
  ]) {
    await theme.click();
    for (const name of [
      'AddIcon',
      'BellSVG',
      'FolderSVG',
      'GroupSVG',
      'MaleSVG',
      'FemaleSVG',
    ]) {
      await expect(foreground(name, 'svg')).toHaveCSS('fill', color);
    }
    for (const name of ['QuranSVG', 'SidebarLeftSVG']) {
      await expect(foreground(name, '[stroke]')).toHaveCSS('stroke', color);
    }
    await expect(foreground('SurahSVG', 'path')).toHaveCSS('fill', color);
    await expect(foreground('CardSVG', 'path')).toHaveCSS('fill', color);
    for (const name of [
      'SidebarLeftSVG',
      'SidebarRightSVG',
      'SplitHorizontalSVG',
      'SplitVerticalSVG',
    ]) {
      const svg = foreground(name, 'svg');
      const paintedSize = await svg.evaluate((icon, split) => {
        const frame = icon.getBoundingClientRect();
        const shapes = [...icon.querySelectorAll('rect')];
        const bounds = (split ? shapes.slice(1) : shapes.slice(0, 1)).map(
          (shape) => shape.getBoundingClientRect()
        );
        const stroke = split ? 0 : frame.width / 24;
        return {
          width:
            Math.max(...bounds.map((box) => box.right)) -
            Math.min(...bounds.map((box) => box.left)) +
            stroke,
          height:
            Math.max(...bounds.map((box) => box.bottom)) -
            Math.min(...bounds.map((box) => box.top)) +
            stroke,
        };
      }, name.startsWith('Split'));
      expect(paintedSize).toEqual({ width: 19, height: 19 });
    }
    for (const state of ['empty', 'full']) {
      await expect(
        tile(`Recycle bin \\(${state}\\)`).locator('svg stop').first()
      ).toHaveCSS('stop-color', 'rgb(39, 166, 159)');
    }
    const screenshot =
      testInfo.project.name === 'mobile' ? tile('QuranSVG') : gallery;
    await screenshot.screenshot({
      path: testInfo.outputPath(`icon-theme-${mode.toLowerCase()}.png`),
    });
  }

  await gallery
    .getByRole('combobox', { name: 'Icon color' })
    .selectOption('brand');
  await expect(foreground('QuranSVG', '[stroke]')).toHaveCSS(
    'stroke',
    'rgb(39, 166, 159)'
  );
  await expect(foreground('FolderSVG', 'svg')).toHaveCSS(
    'fill',
    'rgb(39, 166, 159)'
  );
  await gallery
    .getByRole('combobox', { name: 'Icon color' })
    .selectOption('muted');
  await expect(foreground('QuranSVG', '[stroke]')).toHaveCSS(
    'stroke',
    'rgb(74, 85, 104)'
  );
  await gallery
    .getByRole('combobox', { name: 'Icon color' })
    .selectOption('theme');
  await gallery.getByText('Active app icons', { exact: true }).click();
  await expect(
    gallery.getByRole('checkbox', { name: 'Active app icons' })
  ).not.toBeChecked();
  await expect(foreground('FolderSVG', 'svg')).toHaveCSS(
    'fill',
    'rgb(121, 124, 130)'
  );
  await expect(foreground('AddIcon', 'svg')).toHaveCSS(
    'fill',
    'rgb(52, 54, 55)'
  );
});

test('SurahSVG fits its icon tile at the available preview sizes', async ({
  page,
}, testInfo) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath);
  await page.getByRole('tab', { name: 'Icons', exact: true }).click();

  const tile = page.locator('figure').filter({ hasText: /^SurahSVG$/ });
  const frame = tile.locator('svg');
  const sizePicker = page.getByRole('combobox', { name: 'Icon size' });
  for (const size of ['24', '16', '32', '40']) {
    await sizePicker.selectOption(size);
    await expect(frame).toHaveCSS('width', `${size}px`);
    expect(
      await frame.evaluate((element) => {
        const tileBounds = element.closest('figure')!.getBoundingClientRect();
        const frameBounds = element.getBoundingClientRect();
        return (
          frameBounds.left >= tileBounds.left &&
          frameBounds.right <= tileBounds.right &&
          frameBounds.top >= tileBounds.top &&
          frameBounds.bottom <= tileBounds.bottom
        );
      })
    ).toBe(true);
  }

  const previewTheme = appearanceToggle(page);
  await tile.screenshot({ path: testInfo.outputPath('surah-svg-light.png') });
  await previewTheme.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await tile.screenshot({ path: testInfo.outputPath('surah-svg-dark.png') });
});

test('search reaches components, icons and tokens and copies theme values', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mockSession(page, ['admin']);
  await page.goto(studioPath);
  const search = page.getByPlaceholder('Search the studio');
  await search.fill('folder svg');
  await expect(page.getByText('FolderSVG', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Icon size' }).selectOption('40');
  await expect(
    page.locator('figure').filter({ hasText: 'FolderSVG' }).locator('svg')
  ).toHaveCSS('width', '40px');
  await search.fill('quran sync');
  await expect(
    page.getByText('No matching results', { exact: true })
  ).toBeVisible();
  await search.fill('cardsvg');
  await expect(
    page.locator('figure').filter({ hasText: 'CardSVG' }).locator('svg')
  ).toBeVisible();
  await search.fill('trash');
  await expect(
    page.getByRole('region', { name: 'Icons' }).locator('figcaption')
  ).toHaveText(['Recycle bin (empty)', 'Recycle bin (full)']);
  await search.fill('breakpoints md');
  await expect(
    page.getByText('No matching results', { exact: true })
  ).toBeVisible();
  await search.fill('fontSizes.text12');
  await expect(
    page.getByRole('button', { name: 'Copy fontSizes.text12', exact: true })
  ).toBeVisible();
  await search.fill('colors.brand.500');
  await page
    .getByRole('button', { name: 'Copy colors.brand.500', exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('#27A69F');
  await search.fill('surface.page');
  await expect(
    page.getByRole('button', { name: 'Copy light surface.page' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Copy dark surface.page' }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('#11151c');
  await search.fill('border.default');
  await page.getByRole('button', { name: 'Copy dark border.default' }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('#3f3f3f');
  await search.fill('suhuf.frame');
  await page.getByRole('button', { name: 'Copy dark suhuf.frame' }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('#181818');
  await search.fill('wn.bg');
  await expect(
    page.getByText('No matching results', { exact: true })
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Colors', exact: true }).click();
  await page
    .getByText('Compare light and dark semantic roles', { exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Copy dark surface.page' })
  ).toBeVisible();
  await search.fill('passwordinput');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Example password')).toHaveAttribute(
    'type',
    'text'
  );
  await search.fill('no-such-specimen');
  await expect(
    page.getByText('No matching results', { exact: true })
  ).toBeVisible();
  await search.press('Escape');
  await expect(search).toHaveValue('');
});

test('production controls, dialogs, forms and feedback respond', async ({
  page,
}) => {
  await mockSession(page, ['admin']);
  await page.goto(studioPath);
  const categories = page.getByRole('tablist', {
    name: 'UI Studio categories',
  });
  await expect(
    page.getByRole('button', { name: 'Disabled', exact: true })
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Selected', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');
  const components = categories.getByRole('tab', { name: 'Components' });
  const patterns = categories.getByRole('tab', { name: 'Patterns' });
  const icons = categories.getByRole('tab', { name: 'Icons' });
  await expect(page.getByLabel('Example password')).toHaveCount(0);
  await components.press('End');
  await expect(icons).toBeFocused();
  await expect(icons).toBeInViewport();
  await icons.press('Home');
  await components.press('ArrowRight');
  await expect(patterns).toBeFocused();
  await expect(components).toHaveAttribute('aria-selected', 'true');
  await patterns.press('Enter');
  await expect(patterns).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Patterns' })).toBeVisible();
  await page.getByRole('button', { name: 'Open confirmation' }).click();
  const dialog = page.getByRole('dialog', { name: 'Save the sample note?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Save sample' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Sample saved.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open popover' }).click();
  await expect(page.getByText('Study tip', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await categories.getByRole('tab', { name: 'Forms' }).click();
  const forms = page.getByRole('tabpanel', { name: 'Forms' });
  await expect(forms.getByLabel('Example password')).toBeVisible();
  const includeNotes = forms.getByRole('checkbox', { name: 'Include notes' });
  await expect(includeNotes).toBeChecked();
  await forms.getByText('Include notes', { exact: true }).click();
  await expect(includeNotes).not.toBeChecked();
  await forms.getByRole('button', { name: 'Save collection' }).click();
  await expect(forms.getByText('Enter a collection name.')).toBeVisible();
  await forms.getByLabel('Collection name').fill('Reading group');
  await forms.getByRole('button', { name: 'Save collection' }).click();
  await expect(forms.getByText('Saved “Reading group”.')).toBeVisible();
  await categories.getByRole('tab', { name: 'Feedback' }).click();
  await page.getByRole('button', { name: 'error alert' }).click();
  await expect(page.getByText('This is a sample error alert.')).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss alert' }).click();
  await expect(page.getByText('This is a sample error alert.')).toHaveCount(0);
  await page.getByRole('button', { name: 'success toast' }).click();
  await expect(
    page.getByText('Sample success toast', { exact: true })
  ).toBeVisible();
});

for (const mode of ['light', 'dark'] as const) {
  test(`Tooltips follow ${mode} mode in UI Studio and the Sada window bar`, async ({
    page,
  }) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (theme) => localStorage.setItem('chakra-ui-color-mode', theme),
      mode
    );
    await page.goto(studioPath);
    const background = mode === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)';
    const foreground = mode === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)';
    await page.getByRole('button', { name: 'Add to favorites' }).focus();
    const sharedTooltip = page.getByRole('tooltip', {
      name: 'Add to favorites',
    });
    await expect(sharedTooltip).toBeVisible();
    await expect(sharedTooltip).toHaveCSS('background-color', background);
    await expect(sharedTooltip).toHaveCSS('color', foreground);
    await expect(sharedTooltip.locator('[data-part="arrow-tip"]')).toHaveCSS(
      'background-color',
      background
    );
    await page.keyboard.press('Escape');
    await expect(sharedTooltip).toBeHidden();

    await page.getByPlaceholder('Search the studio').fill('WindowTabBar');
    const windows = page.getByRole('navigation', {
      name: 'Sample window tab bar',
    });
    await windows.getByRole('button', { name: 'Sada', exact: true }).click();
    const readingNotes = windows.getByRole('button', {
      name: 'Reading notes',
      exact: true,
    });
    await readingNotes.focus();
    const windowTooltip = page.getByRole('tooltip', {
      name: 'Reading notes',
      exact: true,
    });
    await expect(windowTooltip).toBeVisible();
    await expect(windowTooltip).toHaveCSS('background-color', background);
    await expect(windowTooltip).toHaveCSS('color', foreground);
  });

  test(`Window tab audio signals follow the foreground app in ${mode} mode`, async ({
    page,
  }, info) => {
    info.setTimeout(60_000);
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (theme) => localStorage.setItem('chakra-ui-color-mode', theme),
      mode
    );
    await page.goto(studioPath);
    await page.getByRole('tab', { name: 'Layout', exact: true }).click();
    const windows = page.getByRole('navigation', {
      name: 'Sample window tab bar',
    });
    const sada = windows.getByRole('button', { name: 'Sada', exact: true });
    const tab = windows
      .locator('[data-window-tab]')
      .filter({ has: page.getByRole('button', { name: 'Sada', exact: true }) });
    const playback = page.getByRole('button', {
      name: 'Simulate Sada playback',
    });
    const indicator = tab.locator('[data-window-tab-audio]');
    const center = indicator.locator('.window-tab-audio-bars > span').nth(20);
    const paint = () =>
      center.evaluate((bar) => getComputedStyle(bar).backgroundImage);
    const before = await tab.evaluate((element) => ({
      background: getComputedStyle(element).backgroundColor,
      border: getComputedStyle(element).border,
      radius: getComputedStyle(element).borderRadius,
    }));
    await playback.click();
    await expect(indicator).toBeVisible();
    await expect(windows.locator('[data-window-tab-audio]')).toHaveCount(1);
    expect(
      await tab.evaluate((element) => ({
        background: getComputedStyle(element).backgroundColor,
        border: getComputedStyle(element).border,
        radius: getComputedStyle(element).borderRadius,
      }))
    ).toEqual(before);
    const suhufPaint = await paint();
    expect(suhufPaint).toContain('linear-gradient');
    await sada.scrollIntoViewIfNeeded();
    const tabBounds = (await tab.boundingBox())!;
    const barBounds = (await center.boundingBox())!;
    expect(barBounds.y + barBounds.height).toBeLessThanOrEqual(tabBounds.y + 3);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(center).toHaveCSS('animation-name', 'none');
    await expect(windows).toHaveScreenshot(
      `window-tab-audio-signals-${mode}.png`,
      {
        style:
          '.window-tab-audio-bars > span { animation: none !important; transform: none !important; }',
      }
    );

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(center).toHaveCSS('animation-name', 'window-tab-audio-level');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(center).toHaveCSS('animation-name', 'none');

    const audioTrigger = tab.getByRole('button', {
      name: 'Playback controls for Sada',
    });
    const controls = page.getByRole('dialog', { name: 'Al-Fatihah' });
    if (info.project.use.hasTouch) await audioTrigger.tap();
    else {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await sada.hover();
      await expect
        .poll(async () => (await tab.boundingBox())?.y)
        .toBeLessThan(tabBounds.y - 1);
    }
    await expect(controls).toBeVisible();
    expect((await tab.boundingBox())?.x).toBe(tabBounds.x);
    await expect(
      windows.getByRole('button', { name: 'Reading notes', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      controls.getByRole('button', { name: 'Pause', exact: true })
    ).toHaveCSS('border-radius', '2px');
    await expect(controls).toHaveScreenshot(`window-tab-playback-${mode}.png`);
    await controls.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(indicator).toHaveCount(0);
    await controls.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(indicator).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(controls).toBeHidden();
    await page.emulateMedia({ reducedMotion: 'reduce' });

    if (info.project.use.hasTouch) await sada.tap();
    else {
      await page.clock.install();
      await sada.click();
      await page.clock.fastForward(250);
      await expect(controls).toBeHidden();
      await page.mouse.move(0, 0);
    }
    await expect(sada).toHaveAttribute('aria-current', 'page');
    await expect.poll(paint).not.toBe(suhufPaint);
    await expect(controls).toBeHidden();
    await audioTrigger.scrollIntoViewIfNeeded();
    await expect(audioTrigger).toBeInViewport();
    await audioTrigger.focus();
    await expect(audioTrigger).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(controls).toBeVisible();
    await expect(
      controls.getByRole('button', { name: 'Pause', exact: true })
    ).not.toHaveCSS('border-radius', '2px');
    await page.keyboard.press('Escape');
    await expect(controls).toBeHidden();
    await expect(audioTrigger).toBeFocused();
    await windows
      .getByRole('button', { name: 'Study references', exact: true })
      .click();
    await expect.poll(paint).toBe(suhufPaint);
    await page
      .getByRole('region', { name: 'Window shell preview' })
      .getByRole('button', { name: 'Minimize window' })
      .click();
    await expect.poll(paint).not.toBe(suhufPaint);
    await playback.click();
    await expect(indicator).toHaveCount(0);
  });

  test(`Layout previews are interactive in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    await mockSession(page, ['admin']);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto(studioPath);
    await page.getByRole('tab', { name: 'Layout', exact: true }).click();
    const layout = page.getByRole('tabpanel', { name: 'Layout' });
    const sidebar = layout.getByRole('navigation', {
      name: 'Sample sidebar',
      exact: true,
    });
    const tabs = layout.getByRole('tablist', { name: 'Sample content tabs' });
    const windows = layout.getByRole('navigation', {
      name: 'Sample window tab bar',
    });
    await expect(sidebar).toBeVisible();
    await expect(windows).toBeVisible();
    const explorerPanels = layout.getByRole('group', {
      name: 'Explorer panel controls',
    });
    const detailsToggle = explorerPanels.getByRole('button', {
      name: 'Details',
    });
    await expect(detailsToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(
      layout.getByRole('heading', { name: 'Responsive grid & XDivider' })
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(
      layout.getByRole('group', { name: 'Sidebar preview', exact: true })
    ).toHaveScreenshot(`ui-studio-sidebar-${mode}.png`);
    await page.screenshot({ path: testInfo.outputPath('layout.png') });
    if (testInfo.project.name === 'mobile') {
      await windows.screenshot({
        path: testInfo.outputPath('window-tab-bar.png'),
      });
    }

    await sidebar.getByRole('button', { name: 'Files' }).click();
    await expect(
      layout
        .getByRole('group', { name: 'Sidebar preview', exact: true })
        .getByRole('status')
    ).toHaveText('Files view');
    const collapse = sidebar.getByRole('button', { name: 'Collapse sidebar' });
    if (testInfo.project.name === 'desktop') {
      await collapse.click();
      await expect(
        sidebar.getByRole('button', { name: 'Expand sidebar' })
      ).toBeVisible();
      await expect(sidebar).toHaveCSS('border-inline-end-width', '1px');
    } else {
      await expect(collapse).toHaveCount(0);
      await expect(sidebar).toHaveCSS('border-block-end-width', '1px');
    }

    const nested = layout.getByRole('group', {
      name: 'Multi-level sidebar preview',
    });
    const featureMenu = nested.getByRole('button', { name: 'Features' });
    if (testInfo.project.name === 'mobile') {
      await featureMenu.click();
      const menu = page.getByRole('menu');
      await menu.getByRole('button', { name: 'Family Tree' }).click();
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      // Capture the menu trigger with visible keyboard focus.
      await nested.getByRole('button', { name: 'Overview' }).focus();
      await page.keyboard.press('Tab');
      await expect(featureMenu).toBeFocused();
    } else {
      await nested.getByRole('button', { name: 'Family Tree' }).click();
    }
    await expect(nested.getByRole('status')).toHaveText('Family Tree view');
    await expect(page).toHaveURL(studioPath);
    await expect(nested).toHaveScreenshot(
      `ui-studio-nested-sidebar-${mode}.png`
    );
    if (testInfo.project.name === 'desktop') {
      await nested.getByRole('button', { name: 'Collapse sidebar' }).click();
      await featureMenu.click();
      await page
        .getByRole('menu')
        .getByRole('button', { name: 'Books' })
        .click();
      await expect(nested.getByRole('status')).toHaveText('Books view');
    }
    await page.keyboard.press('Escape');

    await tabs.getByRole('tab', { name: 'Notes' }).click();
    await expect(layout.getByRole('tabpanel', { name: 'Notes' })).toBeVisible();
    await expect(tabs.getByRole('tab', { name: 'History' })).toBeDisabled();

    await detailsToggle.press('Enter');
    await expect(detailsToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      explorerPanels.getByText('File details', { exact: true })
    ).toBeVisible();
    await explorerPanels
      .getByRole('button', { name: 'Toggle sidebar' })
      .click();
    await expect(
      explorerPanels.getByText('Navigation', { exact: true })
    ).toBeHidden();
    await expect(detailsToggle).toHaveAttribute('aria-expanded', 'true');

    const readingControls = layout.getByRole('group', {
      name: 'Maximized reading controls',
    });
    const readingToolbars = readingControls.getByRole('button', {
      name: 'Reading toolbars',
    });
    await expect(readingToolbars).toHaveAttribute('aria-pressed', 'false');
    await expect(
      readingControls.getByText('Study notes', { exact: true })
    ).toBeVisible();
    await readingControls
      .getByRole('button', { name: 'Hide reading controls' })
      .click();
    await expect(
      readingControls.getByRole('button', { name: 'Toggle split' })
    ).toBeHidden();
    await expect(readingToolbars).toBeHidden();
    await readingControls
      .getByRole('button', { name: 'Show reading controls' })
      .press('Enter');
    await expect(
      readingControls.getByRole('button', { name: 'Toggle split' })
    ).toBeVisible();
    await readingToolbars.click();
    await expect(readingToolbars).toHaveAttribute('aria-pressed', 'true');
    await readingControls
      .getByRole('button', { name: 'Restore workspace' })
      .click();
    await layout.getByRole('button', { name: 'Maximize example' }).click();
    await expect(readingToolbars).toHaveAttribute('aria-pressed', 'false');

    const suhufDivider = layout.getByRole('separator', {
      name: 'Resize sample sidebar',
    });
    await expect(suhufDivider).toHaveCSS('width', '6px');
    await expect(
      layout.getByRole('separator', { name: 'Resize sample book pane' })
    ).toHaveCSS('height', '6px');
    await suhufDivider.press('ArrowRight');
    await expect(suhufDivider).toHaveAttribute('aria-valuenow', '55');
    const sampleTabs = layout.getByRole('tablist', {
      name: 'Sample sidebar tabs',
    });
    const references = sampleTabs.getByRole('tab', {
      name: 'References',
      exact: true,
    });
    await expect(
      sampleTabs.getByRole('tab', { name: 'Book notes' })
    ).toBeVisible();
    if (await references.count()) {
      await references.click();
    } else {
      await layout
        .getByRole('button', { name: 'More sample sidebar tabs' })
        .click();
      await page
        .getByRole('dialog', { name: 'More sample sidebar tabs' })
        .getByRole('button', { name: 'References', exact: true })
        .click();
    }
    await expect(layout.getByText('Sample references').first()).toBeVisible();

    const sadaTab = windows.getByRole('button', { name: 'Sada', exact: true });
    await sadaTab.click();
    await expect(sadaTab).toHaveAttribute('aria-current', 'page');
    await expect(windows.locator('[data-window-tab][data-active]')).toHaveCSS(
      'padding-inline-end',
      '0px'
    );
    await windows
      .getByRole('button', { name: 'Study references', exact: true })
      .click();
    await expect(
      windows.getByRole('button', { name: 'Study references', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    const activeWindow = windows.locator('[data-window-tab][data-active]');
    await activeWindow.getByRole('button', { name: 'Rename window' }).click();
    const title = activeWindow.getByRole('textbox', { name: 'Window title' });
    await title.fill('Shared references');
    await title.press('Enter');
    await expect(
      activeWindow.getByRole('button', { name: 'Shared references' })
    ).toBeVisible();
    await activeWindow.getByRole('button', { name: 'Delete window' }).click();
    const confirmation = page
      .getByRole('dialog')
      .filter({ hasText: 'Delete Shared references and its saved workspace?' });
    await confirmation.getByRole('button', { name: 'Yes' }).click();
    await expect(
      windows.getByRole('button', { name: 'Shared references' })
    ).toHaveCount(0);
    await expect(
      windows.getByRole('button', { name: 'Reading notes' })
    ).toBeVisible();
    await expect(activeWindow).toHaveCount(0);
    const suhufSidebar = layout.getByRole('navigation', {
      name: 'Suhuf sidebar',
    });
    const myFiles = suhufSidebar.getByRole('button', { name: 'My Files' });
    await myFiles.click();
    await expect(myFiles).toHaveAttribute('aria-pressed', 'true');
    await expect(
      suhufSidebar.getByRole('button', { name: 'Library' })
    ).toHaveAttribute('aria-pressed', 'false');
    await expect(page).toHaveURL(studioPath);
  });
}

test('a non-admin cannot discover UI Studio or open its URL', async ({
  page,
}) => {
  await mockSession(page, ['reader']);
  await page.goto('/dashboard');
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByText('UI Studio', { exact: true })).toHaveCount(0);
  await page.goto(studioPath);
  await expect(page).toHaveURL('/forbidden');
  await expect(page.getByText('Access Denied')).toBeVisible();
});

test('UI Studio requires a signed-in session', async ({ page }) => {
  await mockSession(page, null);
  await page.goto(studioPath);
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', { name: title })).toHaveCount(0);
});
