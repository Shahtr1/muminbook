import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';

const path = '/suhuf/hadith-visual';
const quranPath = '/suhuf/hadith-rail-quran-visual';
const source = 'sunan-abi-dawud';
const book = {
  uuid: source,
  label: 'Sunan Abi Dawud',
  order: 1,
  readingStatus: 'ready',
};
const { divisionTotals } = JSON.parse(
  readFileSync(new URL('./fixtures/quran-reader.json', import.meta.url), 'utf8')
);
const ar = {
  title: 'عنوان الحديث',
  text: 'نص الحديث للاختبار',
  grade: 'صحيح',
  attribution: '',
  explanation: '',
  lessons: [],
};
const en = {
  title: 'Example hadith with a complete heading in the hover popover',
  text: 'English text for the reader fixture.',
  grade: 'Authentic hadith',
  attribution: '',
  explanation: Array.from(
    { length: 14 },
    (_, index) => `Explanation paragraph ${index + 1} for the reader fixture.`
  ).join('\n\n'),
  lessons: ['A benefit from the reader fixture.'],
};
const record = {
  id: 65065,
  ar,
  en,
  englishStatus: 'available',
  grade: 'sahih',
  topics: [85],
  reference: 'مرجع الحديث',
  collections: [{ source, number: '51' }],
  sourceEntries: [
    { id: 65065 },
    { id: 66512, label: 'Also in al-Nawawi’s Forty Hadith · #3' },
  ],
  editions: { ar: 'hadeethenc:ar:1:fixture', en: 'hadeethenc:en:1:fixture' },
};
const alternative = {
  ...record,
  id: 66512,
  en: { ...en, text: 'The other source entry has its own wording.' },
};
const pending = {
  ...record,
  id: 65066,
  ar: { ...ar, title: 'عنوان آخر', grade: 'ضعيف' },
  en: undefined,
  englishStatus: 'pending',
  grade: 'daif',
  collections: [{ source }],
  sourceEntries: undefined,
  editions: { ar: 'hadeethenc:ar:2:fixture' },
};
const firstPage = [
  record,
  ...Array.from({ length: 31 }, (_, index) => ({
    ...record,
    id: record.id + index + 10,
    collections: [{ source, number: String(52 + index) }],
    sourceEntries: undefined,
    en: { ...en, title: `Hadith fixture ${index + 2}` },
  })),
];

for (const theme of ['light', 'dark']) {
  test(`Hadith reader rail and editions in ${theme}`, async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    await mockNunitoSans(page);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      theme
    );
    const workspace = {
      _id: 'hadith-visual',
      title: 'Hadith reader',
      config: {
        panels: [
          { direction: 'left', active: true, fileType: 'reading', source },
        ],
      },
    };
    const fixtures: Record<string, unknown> = {
      '/auth/csrf': { csrfToken: 'hadith-visual-token' },
      '/user': { _id: 'reader', email: 'reader@example.test', roles: ['user'] },
      '/windows': [],
      '/books': [
        book,
        { uuid: 'indopak', label: 'Quran', order: 2, readingStatus: 'ready' },
      ],
      '/books/surahs': [],
      '/books/juz': [],
      '/books/quran-structure': divisionTotals,
      '/books/quran-recitations': [],
      '/suhuf/quran-reading-preferences': {},
      '/suhuf/annotations': { items: [], nextCursor: null },
      [path]: workspace,
      [`${path}/config`]: workspace,
      [quranPath]: {
        ...workspace,
        _id: 'hadith-rail-quran-visual',
        title: 'Quran reader',
        config: {
          panels: [
            {
              direction: 'left',
              active: true,
              fileType: 'reading',
              source: 'indopak',
            },
          ],
        },
      },
      [`/books/hadith/${source}/${record.id}`]: record,
      [`/books/hadith/${source}/${alternative.id}`]: alternative,
      [`/books/hadith/${source}/${pending.id}`]: pending,
    };
    const nextPage = Promise.withResolvers<void>();
    let nextPageRequests = 0;
    let readingTextScale: { en?: number; ar?: number } = {};
    await page.route('http://localhost:4005/**', async (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      if (
        pathname === '/suhuf/annotations' &&
        route.request().method() === 'GET'
      ) {
        return route.fulfill({
          json: {
            items:
              searchParams.get('type') === 'bookmark'
                ? []
                : [
                    {
                      _id: 'c'.repeat(24),
                      source,
                      uuid: alternative.id,
                      passage: String(alternative.id),
                      edition: alternative.editions.ar,
                      kind: 'hadith',
                      label: 'Sunan Abi Dawud 51',
                      selectedText: ar.text,
                      comment: 'Compare this Arabic wording',
                      color: 'yellow',
                      offset: 0,
                      status: 'current',
                      createdAt: '2026-01-01T00:00:00Z',
                      updatedAt: '2026-01-01T00:00:00Z',
                    },
                  ],
            nextCursor: null,
          },
        });
      }
      if (
        pathname === '/suhuf/citations' &&
        searchParams.get('uuid') === String(alternative.id)
      ) {
        expect(searchParams.get('language')).toBe('ar');
        return route.fulfill({
          json: {
            citation: {
              address: {
                source,
                edition: alternative.editions.ar,
                kind: 'hadith',
                passage: String(alternative.id),
              },
              label: 'Sunan Abi Dawud 51',
            },
            uuid: alternative.id,
            title: book.label,
            quotationText: ar.text,
            files: [],
          },
        });
      }
      if (
        pathname === '/suhuf/annotations' &&
        route.request().method() === 'POST'
      ) {
        const annotation = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          json: {
            ...annotation,
            _id: 'hadith-highlight-fixture',
            uuid: record.id,
            passage: String(record.id),
            edition: record.editions.en,
            label: 'Sunan Abi Dawud 51',
            kind: 'hadith',
            status: 'current',
            offset: 0,
          },
        });
      }
      if (pathname === '/suhuf/quran-reading-preferences') {
        if (route.request().method() === 'PATCH') {
          readingTextScale = {
            ...readingTextScale,
            ...route.request().postDataJSON().readingTextScale,
          };
        }
        return route.fulfill({ json: { readingTextScale } });
      }
      if (pathname === `/books/hadith/${source}`) {
        const order = searchParams.get('order');
        expect(['number', 'number-desc']).toContain(order);
        if (searchParams.get('grade') === 'daif')
          return route.fulfill({
            json: { items: [pending], next: null, nextGrade: null },
          });
        if (searchParams.has('after')) {
          nextPageRequests += 1;
          expect(searchParams.get('after')).toBe(String(firstPage.at(-1)?.id));
          expect(searchParams.get('afterRef')).toBe('82');
          await nextPage.promise;
          return route.fulfill({
            json: {
              items: [alternative, pending],
              next: null,
              nextReference: null,
            },
          });
        }
        return route.fulfill({
          json: {
            items:
              order === 'number-desc'
                ? firstPage.slice(1).reverse()
                : firstPage,
            next: order === 'number-desc' ? null : firstPage.at(-1)?.id,
            nextReference: order === 'number-desc' ? null : '82',
          },
        });
      }
      return Object.hasOwn(fixtures, pathname)
        ? route.fulfill({ json: fixtures[pathname] })
        : route.fallback();
    });

    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const reader = page.getByRole('region', { name: 'Book text' });
    const passage = reader.locator('[data-reading-text]');
    await expect(passage).toHaveText(en.text, { timeout: 25_000 });
    await expect(passage).toHaveAttribute('lang', 'en');
    await expect(passage).toHaveCSS('font-size', '18px');
    await expect(passage).toHaveCSS('font-family', /Georgia/);
    const heading = reader.getByRole('heading', { name: en.title });
    await expect(reader.getByRole('heading', { name: book.label })).toHaveCount(
      0
    );
    const languageButton = reader.getByRole('button', {
      name: 'Read in Arabic',
    });
    await expect(languageButton).toBeVisible();
    await expect(languageButton).toHaveCSS('width', '36px');
    await expect(languageButton).toHaveCSS('border-top-width', '1px');
    await expect(languageButton.locator('svg')).toHaveCSS('width', '18px');
    const navigation = page.getByRole('navigation', {
      name: 'Hadith navigation',
    });
    const navTop = (await navigation.boundingBox())?.y;
    const [previousArrow, nextArrow] = await Promise.all(
      ['Previous hadith', 'Next hadith'].map((name) =>
        navigation
          .getByRole('button', { name, exact: true })
          .locator('svg')
          .boundingBox()
      )
    );
    const navBounds = (await navigation.boundingBox())!;
    const startInset = previousArrow!.x - navBounds.x;
    const endInset =
      navBounds.x + navBounds.width - nextArrow!.x - nextArrow!.width;
    expect(startInset).toBeGreaterThan(12);
    expect(startInset).toBeLessThan(36);
    expect(endInset).toBeCloseTo(startInset, 0);
    await expect(
      navigation.getByRole('button', { name: 'Previous hadith' })
    ).toBeDisabled();
    const explanation = reader.getByText(en.explanation, { exact: true });
    await expect(explanation).toBeVisible();
    await reader.getByText('Source references', { exact: true }).click();
    const reference = reader.getByText(record.reference, { exact: true });
    await expect(reference).toHaveCSS('font-family', /Amiri/);
    await expect(reference).toHaveCSS('font-size', '22.5px');
    await expect(reference).toBeVisible();
    const fontSize = (element: Element) =>
      Number.parseFloat(getComputedStyle(element).fontSize);
    const originalHeadingSize = await heading.evaluate(fontSize);
    expect(
      originalHeadingSize / (await passage.evaluate(fontSize))
    ).toBeLessThanOrEqual(1.34);
    const originalExplanationSize = await explanation.evaluate(fontSize);
    const originalReferenceSize = await reference.evaluate(fontSize);
    await page.getByRole('button', { name: 'Increase text size' }).click();
    await expect
      .poll(() => heading.evaluate(fontSize))
      .toBeGreaterThan(originalHeadingSize);
    await expect
      .poll(() => explanation.evaluate(fontSize))
      .toBeGreaterThan(originalExplanationSize);
    await expect
      .poll(() => reference.evaluate(fontSize))
      .toBeGreaterThan(originalReferenceSize);
    await expect(passage).toHaveCSS('font-size', '19.8px');
    await reader.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    expect((await navigation.boundingBox())?.y).toBe(navTop);
    await expect(
      navigation.getByRole('button', { name: 'Next hadith' })
    ).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Decrease text size' }).click();
    await expect(passage).toHaveCSS('font-size', '18px');
    await navigation.getByRole('button', { name: 'Next hadith' }).click();
    await expect(
      reader.getByRole('heading', { name: 'Hadith fixture 2' })
    ).toBeVisible();
    await navigation.getByRole('button', { name: 'Previous hadith' }).click();
    await expect(heading).toBeVisible();
    await reader.getByRole('button', { name: /Also in al-Nawawi/ }).click();
    await expect(passage).toHaveText(alternative.en.text);
    await reader.getByRole('button', { name: 'Source entry 1' }).click();
    await expect(passage).toHaveText(en.text);
    await expect(
      reader.getByRole('button', { name: 'Passage actions' })
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Highlight text' }).click();
    const highlightRequest = page.waitForRequest(
      (request) =>
        request.method() === 'POST' &&
        new URL(request.url()).pathname === '/suhuf/annotations'
    );
    await passage.evaluate((node) => {
      const range = document.createRange();
      range.setStart(node.firstChild!, 0);
      range.setEnd(node.firstChild!, 'English text'.length);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    });
    expect((await highlightRequest).postDataJSON()).toMatchObject({
      source,
      passage: record.id,
      language: 'en',
      selectedText: 'English text',
    });
    await page
      .getByRole('button', { name: 'Select text', exact: true })
      .click();
    await reader.getByRole('button', { name: 'Read in Arabic' }).click();
    await expect(passage).toHaveText(ar.text);
    await expect(passage).toHaveAttribute('dir', 'rtl');
    await expect(passage).toHaveCSS('font-family', /Amiri/);
    await expect(passage).toHaveCSS('font-size', '30px');
    await expect
      .poll(() =>
        page.evaluate(
          async () =>
            (await document.fonts.load('30px Amiri', 'نص الحديث')).length
        )
      )
      .toBeGreaterThan(0);
    await reader.screenshot({
      path: info.outputPath('hadith-book-arabic.png'),
    });
    await reader.getByRole('button', { name: 'Read in English' }).click();
    await reader.screenshot({ path: info.outputPath('hadith-book-page.png') });

    const rail = page.getByRole('button', { name: 'Hadiths', exact: true });
    await rail.click();
    const sidebar = page.getByRole('region', { name: 'Hadith sidebar' });
    const filter = sidebar.getByRole('button', {
      name: 'Filter hadith grades',
    });
    const firstRow = sidebar.getByRole('button', {
      name: /#51.*Sahih.*Example hadith/,
    });
    await expect(firstRow).toBeVisible();
    await expect(firstRow).toHaveAttribute('aria-current', 'true');
    await expect(firstRow).toHaveCSS('border-inline-start-width', '0px');
    await expect(firstRow).not.toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)'
    );
    await expect(firstRow.getByText('2 source entries')).toBeVisible();
    const secondaryColor = await firstRow
      .getByText('2 source entries')
      .evaluate((label) => getComputedStyle(label).color);
    await expect(firstRow.getByText(en.title)).toHaveCSS(
      '-webkit-line-clamp',
      '3'
    );
    await expect(firstRow.getByText(en.title)).toHaveCSS(
      'text-align',
      'justify'
    );
    if (info.project.name === 'desktop') {
      await firstRow.hover();
      await expect(page.getByRole('tooltip').getByText(en.title)).toBeVisible();
      await expect(page.getByRole('tooltip')).toHaveText(en.title);
    }
    const topics = page.getByRole('button', { name: 'Topics', exact: true });
    for (const section of ['Topics', 'Comments', 'Highlights', 'Bookmarks']) {
      const upper = await rail.boundingBox();
      const lower = await page
        .getByRole('button', { name: section, exact: true })
        .boundingBox();
      expect(lower?.x).toBe(upper?.x);
      expect(lower?.y).toBeGreaterThan(upper?.y ?? 0);
    }
    await expect
      .poll(async () => (await topics.boundingBox())!.y)
      .toBeLessThan(
        (await page
          .getByRole('button', { name: 'Comments', exact: true })
          .boundingBox())!.y
      );
    await topics.click();
    await expect(sidebar).toHaveText('');
    await rail.click();
    await info.attach('Hadith sidebar', {
      body: await sidebar.screenshot({
        path: info.outputPath('hadith-sidebar.png'),
      }),
      contentType: 'image/png',
    });

    const results = sidebar.getByLabel('Hadith results');
    expect(await results.getByRole('listitem').count()).toBeLessThan(
      firstPage.length
    );
    const search = sidebar.getByPlaceholder('Search hadiths');
    const headerTop = (await search.boundingBox())?.y;
    await results.evaluate((list) => {
      list.scrollTop = list.scrollHeight;
    });
    try {
      await expect(
        sidebar.getByRole('status', { name: 'Loading more hadiths' })
      ).toBeVisible();
      await expect(sidebar.locator('[data-loading-ring]')).toHaveCount(0);
    } finally {
      nextPage.resolve();
    }
    const weakRow = sidebar.getByRole('button', {
      name: new RegExp(`Da‘if.*${pending.ar.title}`),
    });
    await expect(weakRow).toBeAttached();
    const reason = weakRow.getByText(
      'English is pending for this Arabic revision.'
    );
    await expect(reason).toHaveCSS('color', secondaryColor);
    await expect(weakRow.getByText(pending.ar.title)).toHaveCSS(
      'font-family',
      /Amiri/
    );
    await expect(weakRow.getByText(pending.ar.title)).toHaveCSS(
      'font-size',
      info.project.name === 'mobile' ? '19px' : '21px'
    );
    await expect(weakRow.getByText(pending.ar.title)).toHaveCSS(
      '-webkit-line-clamp',
      '2'
    );
    await expect(
      weakRow.locator('xpath=ancestor::*[@role="listitem"]')
    ).toHaveCSS('height', info.project.name === 'mobile' ? '108px' : '124px');
    await expect(weakRow).not.toContainText('#');
    expect((await search.boundingBox())?.y).toBe(headerTop);
    await expect(filter).toBeVisible();

    const endRow = sidebar.getByRole('button', { name: /^#82.*Sahih/ });
    await endRow.click();
    await topics.click();
    await rail.click();
    await expect(endRow).toHaveAttribute('aria-current', 'true');
    await expect(
      endRow.locator('xpath=ancestor::*[@role="listitem"]')
    ).toBeInViewport({ ratio: 1 });
    await results.evaluate((list) => {
      list.scrollTop = 0;
    });
    const virtualRows = await results.evaluate((list) => ({
      rendered: list.querySelectorAll('[role="listitem"]').length,
      visible: Math.ceil(
        list.clientHeight /
          (list.firstElementChild?.getBoundingClientRect().height || 1)
      ),
    }));
    expect(virtualRows.rendered).toBeLessThanOrEqual(virtualRows.visible + 6);
    expect(nextPageRequests).toBe(1);
    await firstRow.click();
    if (info.project.name === 'mobile') await rail.click();

    const sort = sidebar.getByRole('button', {
      name: 'Sort hadiths',
      exact: true,
    });
    expect((await sort.boundingBox())!.x).toBeLessThan(
      (await filter.boundingBox())!.x
    );
    await sort.click();
    const sorting = page.getByRole('dialog', { name: 'Sort hadiths' });
    await expect(
      sorting.getByRole('radio', { name: 'Number ascending' })
    ).toBeChecked();
    await sorting.getByText('Number descending', { exact: true }).click();
    await expect(firstRow).toHaveAttribute('aria-current', 'true');
    await expect(firstRow).toBeInViewport({ ratio: 1 });
    await expect(
      sidebar.getByText('Current hadith', { exact: true })
    ).toHaveCount(0);
    const nextRow = sidebar.getByRole('button', { name: /^#82.*Sahih/ });
    await nextRow.click();
    if (info.project.name === 'mobile') {
      await expect(sidebar).toBeHidden();
      await rail.click();
    }
    await expect(nextRow).toHaveAttribute('aria-current', 'true');
    await navigation.getByRole('button', { name: 'Next hadith' }).click();
    await expect(
      reader.getByRole('heading', { name: 'Hadith fixture 31' })
    ).toBeVisible();
    await navigation.getByRole('button', { name: 'Previous hadith' }).click();
    if (info.project.name === 'mobile') await rail.click();
    await expect(nextRow).toHaveAttribute('aria-current', 'true');
    await rail.click();
    await rail.click();
    await expect(nextRow).toHaveAttribute('aria-current', 'true');

    await filter.click();
    const grades = page.getByRole('dialog', { name: 'Hadith grades' });
    await expect(
      grades.getByRole('radio', { name: 'All grades' })
    ).toBeChecked();
    const gradePills = grades.locator(
      '[data-scope="radio-group"][data-part="item-text"] .chakra-badge'
    );
    await expect(gradePills).toHaveText([
      'Sahih',
      'Hasan',
      'Da‘if',
      'Other grades',
    ]);
    const pillColors = await gradePills.evaluateAll((pills) =>
      pills.map((pill) => getComputedStyle(pill).backgroundColor)
    );
    const pillTops = await gradePills.evaluateAll((pills) =>
      pills.map((pill) => pill.getBoundingClientRect().top)
    );
    expect(new Set(pillColors).size).toBe(4);
    expect(
      pillTops.every((top, index) => index === 0 || top > pillTops[index - 1]!)
    ).toBe(true);
    await expect(grades.getByRole('button', { name: /^About / })).toHaveCount(
      4
    );
    await expect(
      grades.getByRole('button', { name: 'About All grades' })
    ).toHaveCount(0);
    const hasanInfo = grades.getByRole('button', { name: 'About Hasan' });
    await hasanInfo.click();
    await expect(hasanInfo).toHaveAttribute('aria-expanded', 'true');
    await expect(grades.getByText(/An accepted report/)).toBeVisible();
    await grades.screenshot({ path: info.outputPath('hadith-grade-info.png') });
    await expect(
      grades.getByRole('radio', { name: 'All grades' })
    ).toBeChecked();
    await hasanInfo.click();
    await expect(grades.getByText(/An accepted report/)).toBeHidden();
    await grades.getByText('Da‘if', { exact: true }).click();
    await expect(
      sidebar.getByRole('button', { name: /Example hadith/ })
    ).toHaveCount(0);
    await expect(passage).toHaveText(en.text);
    await weakRow.click();
    await expect(reader.getByRole('status')).toHaveText(
      'English is pending for this Arabic revision.'
    );
    await expect(passage).toHaveAttribute('lang', 'ar');
    await expect(reader.getByText('Da‘if · ضعيف')).toBeVisible();
    if (info.project.name === 'mobile') await rail.click();
    await expect(weakRow).toHaveAttribute('aria-current', 'true');
    await page.getByRole('button', { name: 'Comments', exact: true }).click();
    await sidebar
      .getByRole('button', { name: /Compare this Arabic wording/ })
      .click();
    await expect(passage).toHaveAttribute('lang', 'ar');
    await expect(passage.locator('xpath=..')).toHaveAttribute(
      'data-reading-passage-uuid',
      String(alternative.id)
    );
    await expect(
      page.getByRole('button', { name: 'Expand bottom panel' })
    ).toBeVisible();

    const railLabels = [
      'Hadiths',
      'Topics',
      'Comments',
      'Highlights',
      'Bookmarks',
    ];
    const measureRail = async (labels: string[]) =>
      Promise.all(
        labels.map(async (label) => {
          const button = page
            .getByRole('region', { name: 'Left pane' })
            .getByRole('button', { name: label, exact: true });
          const icon = button.locator('svg');
          const iconSize = info.project.name === 'mobile' ? '13px' : '15px';
          await expect(icon).toHaveCSS('width', iconSize);
          await expect(icon).toHaveCSS('height', iconSize);
          const { width, height } = (await button.boundingBox())!;
          return { width, height };
        })
      );
    const [hadiths, topicsControl, ...hadithButtons] =
      await measureRail(railLabels);
    expect(topicsControl).toEqual(hadiths);
    await page.goto(quranPath, { waitUntil: 'domcontentloaded' });
    expect(await measureRail(['List', ...railLabels.slice(2)])).toEqual([
      hadiths,
      ...hadithButtons,
    ]);
  });
}
