import { expect, test as base, type Page, type Route } from '@playwright/test';
import type { SuhufConfig } from '../../packages/suhuf/src/types';

const apiOrigin = 'http://localhost:4005';
const test = base.extend<{ isolateReadingApi: void }>({
  isolateReadingApi: [
    async ({ page }, use) => {
      const unexpected: string[] = [];
      await page.route(`${apiOrigin}/**`, (route) => {
        const request = route.request();
        unexpected.push(
          `${request.method()} ${new URL(request.url()).pathname}`
        );
        return route.abort();
      });
      await use();
      expect(
        unexpected,
        'Reading fixtures must handle every API request'
      ).toEqual([]);
    },
    { auto: true },
  ],
});

test.use({ storageState: { cookies: [], origins: [] } });

function verse(uuid: number, text: string, surahStart = false) {
  return {
    _id: String(uuid),
    uuid,
    surahId: 'surah',
    surahStart,
    ayahNumber: surahStart ? 1 : uuid,
    content: { text },
  };
}

async function openReading(
  page: Page,
  source: 'indopak' | 'sahih',
  respond: (route: Route) => Promise<void>,
  split = false,
  beforeSave?: () => Promise<void>
) {
  // The reader warms chapter audio even when the fixture never starts playback.
  // Keep the request in the mocked session so it cannot trigger a real sign-in flow.
  await page.route(
    'http://localhost:4005/books/quran-recitations/*/*',
    (route) =>
      route.fulfill({
        status: 404,
        json: { message: 'No recitation in fixture' },
      })
  );
  await page.route('http://localhost:4005/windows/usage', (route) =>
    route.fulfill({ status: 204 })
  );
  await page.route(
    (url) => url.origin === apiOrigin && url.pathname === '/suhuf/annotations',
    (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ json: { items: [], nextCursor: null } })
        : route.fallback()
  );
  const config: SuhufConfig = {
    layout: { isSplit: split, splitRatio: [50, 50], connectionTabs: [] },
    panels: [
      {
        active: true,
        direction: 'left',
        fileType: 'reading',
        source,
        activeTabId: 'book:' + source,
        tabs: [{ id: 'book:' + source, fileType: 'reading', source }],
      },
      ...(split
        ? [
            {
              active: false,
              direction: 'right',
              fileType: 'reading' as const,
              source,
              activeTabId: 'book:' + source,
              tabs: [
                { id: 'book:' + source, fileType: 'reading' as const, source },
              ],
            } as const,
          ]
        : []),
    ],
  };
  const workspace = { _id: 'reading-test', title: 'Reading test', config };
  const responses: Record<string, unknown> = {
    '/auth/csrf': { csrfToken: 'reading-test-token' },
    '/user': {
      _id: 'reader',
      name: 'Reader',
      email: 'reader@example.test',
      roles: ['user'],
    },
    '/suhuf/reading-test': workspace,
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    '/books': [{ uuid: source, label: 'Reading fixture' }],
    '/books/quran-structure': {},
    '/books/quran-recitations': [],
    '/books/surahs': [{ _id: 'surah', name: 'Surah fixture' }],
    '/books/juz': [],
    '/suhuf/quran-reading-preferences': {},
    '/windows': [],
    '/windows/sada': {
      open: false,
      view: 'browse',
      category: 'Surahs',
      reciter: '',
      search: '',
    },
  };
  await page.route(
    'http://localhost:4005/suhuf/reading-test/config',
    async (route) => {
      await beforeSave?.();
      const patch: SuhufConfig = route.request().postDataJSON();
      Object.assign(config, {
        ...patch,
        layout: { ...config.layout, ...patch.layout },
        positions: { ...config.positions, ...patch.positions },
        readingFiles: { ...config.readingFiles, ...patch.readingFiles },
      });
      return route.fulfill({ json: workspace });
    }
  );
  await page.route(
    (url) =>
      url.origin === apiOrigin &&
      (Object.hasOwn(responses, url.pathname) ||
        url.pathname === `/books/${source}`),
    async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === `/books/${source}`) return respond(route);
      await route.fulfill({ json: responses[pathname] });
    }
  );
  await page.goto('/suhuf/reading-test');
  return page.getByRole('region', { name: 'Book text' });
}

test('prefetches Quran text without moving the viewport and wraps across the fetch boundary', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1060, height: 650 });
  const firstPage = [
    verse(1, 'ٱلْحَمْدُ', true),
    ...Array.from({ length: 37 }, (_, i) =>
      verse(i + 2, 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ مَـٰلِكِ يَوْمِ ٱلدِّينِ '.repeat(10))
    ),
    verse(39, 'وَٱلْعَصْرِ', true),
    verse(40, 'نِهَايَةُ'),
  ];
  const cursorRequests: string[] = [];
  let releasePage!: () => void;
  const pendingResponse = new Promise<void>((resolve) => {
    releasePage = resolve;
  });
  const reader = await openReading(page, 'indopak', async (route) => {
    const after = new URL(route.request().url()).searchParams.get('afterUuid');
    if (after) {
      cursorRequests.push(after);
      await pendingResponse;
    }
    await route.fulfill({
      json: {
        data: after
          ? [verse(41, 'بِدَايَةُ'), verse(42, 'قُلْ هُوَ ٱللَّهُ أَحَدٌ '.repeat(25))]
          : firstPage,
        nextCursor: after ? 42 : 40,
        hasNext: !after,
      },
    });
  });
  const initialVerse = reader.getByText('ٱلْحَمْدُ', { exact: true });
  await expect(initialVerse).toBeVisible();
  const before = await reader.evaluate((element) => ({
    height: element.scrollHeight,
    viewport: element.clientHeight,
  }));
  expect(before.height).toBeGreaterThan(before.viewport * 5);
  expect(cursorRequests).toEqual([]);

  const nearEnd = before.height - before.viewport - 200;
  const continuedScroll = nearEnd + 120;
  await reader.evaluate((element, top) => (element.scrollTop = top), nearEnd);
  await expect.poll(() => cursorRequests.slice()).toEqual(['40']);
  try {
    await expect(initialVerse).toHaveCount(0);
    expect(await reader.locator('[data-reading-line]').count()).toBeLessThan(
      40
    );
    expect(await reader.evaluate((element) => element.scrollTop)).toBe(nearEnd);
    await reader.hover();
    await page.mouse.wheel(0, 120);
    await expect
      .poll(() => reader.evaluate((element) => element.scrollTop))
      .toBe(continuedScroll);
  } finally {
    releasePage();
  }

  const boundaryLine = reader
    .locator('[data-reading-line]')
    .filter({ hasText: 'نِهَايَةُ' });
  await expect(boundaryLine).toContainText('بِدَايَةُ');
  expect(await reader.evaluate((element) => element.scrollTop)).toBe(
    continuedScroll
  );
  expect(
    await reader.evaluate((element) => element.scrollHeight)
  ).toBeGreaterThan(before.height);
  expect(cursorRequests).toEqual(['40']);

  await reader.evaluate((element) => (element.scrollTop = 0));
  await expect(initialVerse).toBeVisible();
});

for (const source of ['indopak', 'sahih'] as const) {
  test(`resumes ${source} scrolling during a position save without measuring visible lines again`, async ({
    page,
  }) => {
    const configPath = 'http://localhost:4005/suhuf/reading-test/config';
    const releaseSave = Promise.withResolvers<void>();
    const reader = await openReading(
      page,
      source,
      (route) =>
        route.fulfill({
          json: {
            data: Array.from({ length: 120 }, (_, index) =>
              verse(
                index + 1,
                (source === 'indopak'
                  ? 'ٱلْحَمْدُ لِلَّهِ '
                  : 'Praise belongs to Allah. '
                ).repeat(16)
              )
            ),
            hasNext: false,
          },
        }),
      false,
      () => releaseSave.promise
    );
    const first = reader.locator('[data-reading-line]').first();
    await expect(first).toBeVisible();
    const initialOffset = 1800;
    const measurements = await reader.evaluateHandle((element, top) => {
      const descriptor = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        'offsetWidth'
      )!;
      const reads = new Map<HTMLElement, number>();
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
        ...descriptor,
        get(this: HTMLElement) {
          if (this.matches('[data-reading-run]'))
            reads.set(this, (reads.get(this) ?? 0) + 1);
          return descriptor.get!.call(this);
        },
      });
      element.scrollTop = top;
      return reads;
    }, initialOffset);
    await expect
      .poll(() => measurements.evaluate((reads) => reads.size))
      .toBeGreaterThan(0);
    await reader.hover();
    try {
      const saveStarted = page.waitForRequest(configPath, { timeout: 5_000 });
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await saveStarted;
      await page.mouse.wheel(0, 4);
      await expect
        .poll(() => reader.evaluate((element) => element.scrollTop))
        .toBe(initialOffset + 4);
      for (const delta of [5, 8, 45, 80]) await page.mouse.wheel(0, delta);
      await expect
        .poll(() => reader.evaluate((element) => element.scrollTop))
        .toBe(initialOffset + 142);
    } finally {
      releaseSave.resolve();
    }
    await page.mouse.wheel(0, 60);
    await expect
      .poll(() => reader.evaluate((element) => element.scrollTop))
      .toBe(initialOffset + 202);
    expect(
      await measurements.evaluate((reads) => Math.max(...reads.values()))
    ).toBe(1);
    await measurements.dispose();
  });
}

test('keeps nearby Quran lines mounted while the counter follows the scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1060, height: 850 });
  const text = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ';
  const data = Array.from({ length: 120 }, (_, index) => {
    const uuid = index + 1;
    return {
      ...verse(uuid, text, uuid === 1),
      passage: {
        uuid,
        ayahNumber: uuid,
        divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
        starts: [],
      },
    };
  });
  const reader = await openReading(page, 'indopak', (route) =>
    route.fulfill({ json: { data, hasNext: false } })
  );
  const tools = page.getByRole('navigation', { name: 'Reading tools' });
  await expect(tools.getByText('1:1', { exact: true })).toBeVisible();
  const first = reader.locator('[data-reading-ayah="1"] [data-reading-text]');
  const second = reader.locator('[data-reading-ayah="2"] [data-reading-text]');
  await expect(first).toHaveText(text);
  await expect(second).toHaveText(text);

  const lines = reader.locator('[data-reading-line]');
  const initial = await lines.count();
  const nextTop = await second.evaluate((element) => {
    const line = element.closest('[data-reading-line]')!;
    const viewport = line.closest('[aria-label="Book text"]')!;
    return (
      line.getBoundingClientRect().top -
      viewport.getBoundingClientRect().top +
      1
    );
  });
  await reader.evaluate((element, top) => (element.scrollTop = top), nextTop);
  await expect(tools.getByText('1:2', { exact: true })).toBeVisible();
  await expect(lines).toHaveCount(initial);

  const last = reader.locator('[data-reading-ayah="120"] [data-reading-text]');
  await reader.evaluate(
    (element) => (element.scrollTop = element.scrollHeight)
  );
  await expect(last).toBeInViewport();
  await expect(last).toHaveText(text);
  await expect.poll(() => lines.count()).toBeLessThan(60);
});

test('keeps the visible text anchored when the Quran reader narrows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1060, height: 650 });
  const reader = await openReading(page, 'indopak', (route) =>
    route.fulfill({
      json: {
        data: Array.from({ length: 40 }, (_, i) =>
          verse(
            i + 1,
            Array.from({ length: 30 }, (_, j) => `آيَة${i}كَلِمَة${j}`).join(' ')
          )
        ),
        hasNext: false,
        nextCursor: null,
      },
    })
  );

  await expect(reader.locator('[data-reading-line]').first()).toBeVisible();
  await reader.evaluate((element) => (element.scrollTop = 1807));
  // The virtualized rows update after the reader handles the scroll event.
  let anchor = '';
  await expect
    .poll(async () => {
      anchor = await reader.evaluate((element) => {
        const top = element.getBoundingClientRect().top;
        const line = Array.from(
          element.querySelectorAll('[data-reading-line]')
        ).find((row) => row.getBoundingClientRect().bottom > top);
        return line?.textContent?.split(' ')[0] ?? '';
      });
      return anchor;
    })
    .toMatch(/آيَة\d+كَلِمَة\d+/);
  const originalWidth = await reader.evaluate((element) => element.clientWidth);
  // The first word may move sideways within its line at the new width.
  await page.setViewportSize({ width: 440, height: 650 });
  await expect
    .poll(() =>
      reader.evaluate(
        (element, { word, originalWidth }) => {
          const top = element.getBoundingClientRect().top;
          const line = Array.from(
            element.querySelectorAll('[data-reading-line]')
          ).find((row) => row.getBoundingClientRect().bottom > top);
          return {
            narrowed: element.clientWidth < originalWidth,
            anchored: line?.textContent?.includes(word),
            offset: line
              ? Math.round(top - line.getBoundingClientRect().top)
              : null,
          };
        },
        { word: anchor, originalWidth }
      )
    )
    .toEqual({ anchored: true, narrowed: true, offset: 7 });
});

test('the English reader gives each ayah its own numbered line', async ({
  page,
}) => {
  const reader = await openReading(page, 'sahih', (route) =>
    route.fulfill({
      json: {
        data: [verse(1, 'First ayah.'), verse(2, 'Second ayah.')],
        hasNext: false,
        nextCursor: null,
      },
    })
  );
  const lines = reader.locator('[data-reading-line]');
  await expect(lines).toHaveCount(2);
  await expect(lines.locator('[data-reading-text]')).toHaveText([
    'First ayah.',
    'Second ayah.',
  ]);
  await expect(lines.nth(0).getByLabel('Ayah 1', { exact: true })).toHaveText(
    '1'
  );
  await expect(lines.nth(1).getByLabel('Ayah 2', { exact: true })).toHaveText(
    '2'
  );
});

test('a word wider than a narrow Arabic reader fits without a horizontal scrollbar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  const word = 'الرَّحْمَٰنِ'.repeat(16);
  const reader = await openReading(page, 'indopak', (route) =>
    route.fulfill({
      json: { data: [verse(1, word, true)], hasNext: false },
    })
  );
  const text = reader.locator('[data-reading-text]').filter({ hasText: word });
  await expect(text).toBeVisible();
  await expect(text).toHaveText(word);
  await expect(reader).toHaveCSS('overflow-x', 'hidden');
  await expect(reader).toHaveCSS('overflow-y', 'scroll');
  const readerBox = (await reader.boundingBox())!;
  const textBox = (await text.boundingBox())!;
  expect(textBox.x).toBeGreaterThanOrEqual(readerBox.x - 1);
  expect(textBox.x + textBox.width).toBeLessThanOrEqual(
    readerBox.x + readerBox.width + 1
  );
});

test('centers ayah numbers and fits up to three digits inside the marker', async ({
  page,
}) => {
  const numbers = [9, 99, 286];
  const reader = await openReading(page, 'indopak', (route) =>
    route.fulfill({
      json: {
        data: numbers.map((number, index) => ({
          ...verse(index + 1, 'الْحَمْدُ لِلَّهِ'),
          ayahNumber: number,
        })),
        hasNext: false,
      },
    })
  );
  for (const width of [390, 1160]) {
    await page.setViewportSize({ width, height: 650 });
    const fontSizes: number[] = [];
    for (const digits of ['٩', '٩٩', '٢٨٦']) {
      const label = reader
        .locator('svg text')
        .filter({ hasText: new RegExp(`^${digits}$`) });
      await expect(label).toBeVisible();
      await expect(label.locator('..')).toHaveCSS(
        'width',
        width < 768 ? '30px' : '40px'
      );
      const { horizontalOffset, verticalOffset, widthRatio, fontSize } =
        await label.evaluate(async (element: SVGTextElement) => {
          const markerSize = element.ownerSVGElement!.viewBox.baseVal.width;
          const { fontFamily, fontSize } = getComputedStyle(element);
          if (element.textContent)
            await document.fonts.load(
              `${fontSize} ${fontFamily}`,
              element.textContent
            );
          const context = document.createElement('canvas').getContext('2d')!;
          context.font = `${fontSize} ${fontFamily}`;
          context.direction = 'ltr';
          context.textAlign = 'center';
          const glyphs = context.measureText(element.textContent!);
          return {
            horizontalOffset:
              (glyphs.actualBoundingBoxRight - glyphs.actualBoundingBoxLeft) /
              2,
            verticalOffset:
              element.getStartPositionOfChar(0).y -
              markerSize / 2 +
              (glyphs.actualBoundingBoxDescent -
                glyphs.actualBoundingBoxAscent) /
                2,
            widthRatio:
              (glyphs.actualBoundingBoxLeft + glyphs.actualBoundingBoxRight) /
              markerSize,
            fontSize: parseFloat(fontSize),
          };
        });
      expect(Math.abs(horizontalOffset)).toBeLessThanOrEqual(1);
      expect(Math.abs(verticalOffset)).toBeLessThanOrEqual(1);
      expect(
        widthRatio,
        `${digits} at ${fontSize}px in a ${width}px viewport`
      ).toBeLessThan(0.8);
      fontSizes.push(fontSize);
    }
    expect(fontSizes[0]).toBeGreaterThan(fontSizes[1]);
    expect(fontSizes[1]).toBeGreaterThan(fontSizes[2]);
  }
});

test('highlights and selects the whole wrapped ayah without its number', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 650 });
  const text = Array.from({ length: 8 }, () => 'قُلْ هُوَ اللَّهُ أَحَدٌ').join(' ');
  const reader = await openReading(page, 'indopak', (route) =>
    route.fulfill({
      json: { data: [verse(1, text), verse(2, 'اللَّهُ الصَّمَدُ')], hasNext: false },
    })
  );
  const parts = reader.locator('[data-reading-ayah="1"]');
  await expect.poll(() => parts.count()).toBeGreaterThan(1);
  await parts.first().hover();
  await expect
    .poll(() =>
      parts.evaluateAll((elements) =>
        elements.every((element) => element.hasAttribute('data-highlighted'))
      )
    )
    .toBe(true);
  await expect(
    reader.locator('[data-reading-ayah="2"][data-highlighted]')
  ).toHaveCount(0);
  const marker = parts.last().locator('svg').locator('..');
  await expect(marker).toHaveCSS('user-select', 'none');
  await expect(marker).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(parts.last()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(parts.last().locator('[data-reading-text]')).not.toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)'
  );
  await parts.first().click();
  const selection = await page.evaluate(() =>
    window.getSelection()?.toString()
  );
  expect(selection?.replace(/\s+/g, ' ').trim()).toBe(text);
  expect(
    await marker.evaluate((element) =>
      window.getSelection()?.containsNode(element, true)
    )
  ).toBe(false);
  const highlighted = await reader.evaluate((pane) => {
    pane
      .querySelector('[data-reading-ayah="2"] [data-reading-text]')!
      .dispatchEvent(
        new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })
      );
    // Hover should update the visible fragments before the browser paints the next frame.
    return Array.from(
      pane.querySelectorAll('[data-reading-ayah][data-highlighted]'),
      (part) => part.getAttribute('data-reading-ayah')
    );
  });
  expect(highlighted).toEqual(
    Array(await reader.locator('[data-reading-ayah="2"]').count()).fill('2')
  );
});

test('split Suhuf panes scroll independently and share the themed scrollbar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1160, height: 880 });
  const readers = await openReading(
    page,
    'indopak',
    (route) =>
      route.fulfill({
        json: {
          data: Array.from({ length: 40 }, (_, i) =>
            verse(i + 1, 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ مَـٰلِكِ يَوْمِ ٱلدِّينِ '.repeat(6))
          ),
          hasNext: false,
          nextCursor: null,
        },
      }),
    true
  );
  await expect(readers).toHaveCount(2);
  for (const reader of await readers.all()) {
    await expect(reader.locator('[data-reading-line]').first()).toBeVisible();
  }
  const viewportSizes = () =>
    readers.evaluateAll((panes) =>
      panes.map(({ clientWidth, clientHeight }) => [clientWidth, clientHeight])
    );
  const beforeScroll = await viewportSizes();
  for (const reader of await readers.all())
    await expect(reader).toHaveCSS('--suhuf-scrollbar-active', '#27A69F');
  await readers.first().evaluate((element) => (element.scrollTop = 250));
  expect(
    await readers.evaluateAll((panes) => panes.map((pane) => pane.scrollTop))
  ).toEqual([250, 0]);
  await expect.poll(viewportSizes).toEqual(beforeScroll);

  const scrollbarStyles = () =>
    readers.evaluateAll((panes) =>
      panes.map((pane) => ({
        display: getComputedStyle(pane, '::-webkit-scrollbar').display,
        color: getComputedStyle(pane, '::-webkit-scrollbar-thumb')
          .backgroundColor,
      }))
    );
  const light = { display: 'block', color: 'rgb(126, 131, 138)' };
  await expect.poll(scrollbarStyles).toEqual([light, light]);
  await page.evaluate(() =>
    localStorage.setItem('chakra-ui-color-mode', 'dark')
  );
  await page.reload();
  const dark = { display: 'block', color: 'rgb(116, 121, 128)' };
  await expect.poll(scrollbarStyles).toEqual([dark, dark]);
});
