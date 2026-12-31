import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { matchBookAnnotationText } from '@muminbook/core';
import type { BookAnnotation } from '../../packages/suhuf/src/services/suhuf.service';
import type { SuhufConfig, SuhufPanel } from '../../packages/suhuf/src/types';
import { positionKey } from '../../packages/suhuf/src/workspace/workspacePositionKey';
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
  en: {
    ...en,
    text: 'The other source entry has its own wording.',
    explanation: ar.text,
  },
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

test('restores each hadith reader and reopens saved annotations and bookmarks', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  await mockNunitoSans(page);
  const other = {
    ...book,
    uuid: 'sunan-ibn-majah',
    label: 'Sunan Ibn Majah',
    order: 2,
  };
  const tabs = [book, other].map(({ uuid, label }) => ({
    id: `book:${uuid}`,
    fileType: 'reading' as const,
    source: uuid,
    name: label,
  }));
  const panels: SuhufPanel[] = [
    {
      direction: 'left',
      active: true,
      fileType: 'reading',
      source,
      tabs,
      activeTabId: tabs[0].id,
    },
  ];
  const config: SuhufConfig = {
    panels,
    layout: {
      isBottomTabOpen: false,
      bottomTab: tabs[0].id,
      connectionTabs: [book, other].map(({ uuid, label }) => ({
        kind: 'book',
        source: uuid,
        name: label,
      })),
    },
  };
  const tallRecord = {
    ...record,
    reference: 'صحيح البخاري (1/12) (18).\nشرح آخر (1/3).',
    en: {
      ...en,
      text: Array(40).fill(en.text).join('\n\n'),
      lessons: [...en.lessons, 'A second benefit to discuss.'],
    },
    ar: {
      ...ar,
      text: Array(40).fill(ar.text).join('\n\n'),
      explanation: ar.text,
    },
  };
  const second = {
    ...tallRecord,
    id: 65075,
    collections: [{ source, number: '52' }],
    sourceEntries: undefined,
    en: { ...tallRecord.en, title: 'Another hadith fixture' },
  };
  const annotations: BookAnnotation[] = [];
  let holdPositionSaves = false;
  await page.route('http://localhost:4005/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    const fixtures: Record<string, unknown> = {
      '/auth/csrf': { csrfToken: 'hadith-visual-token' },
      '/user': { _id: 'reader', email: 'reader@example.test', roles: ['user'] },
      '/windows': [],
      '/books': [book, other],
      '/books/surahs': [],
      '/books/juz': [],
      '/books/quran-structure': divisionTotals,
      '/books/quran-recitations': [],
      '/suhuf/quran-reading-preferences': {},
      '/suhuf/annotations': { items: [], nextCursor: null },
      [`/books/hadith/${source}`]: { items: [tallRecord, second], next: null },
      [`/books/hadith/${source}/${record.id}`]: tallRecord,
      [`/books/hadith/${source}/${second.id}`]: second,
      [`/books/hadith/${other.uuid}`]: {
        items: [
          { ...record, collections: [{ source: other.uuid, number: '1' }] },
        ],
        next: null,
      },
    };
    if (
      pathname === '/suhuf/annotations' &&
      route.request().method() === 'GET'
    ) {
      return route.fulfill({
        json: {
          items: annotations.filter(
            (item) =>
              item.source === searchParams.get('source') &&
              (searchParams.get('type') !== 'bookmark' ||
                item.type === 'bookmark')
          ),
          nextCursor: null,
        },
      });
    }
    if (
      pathname === '/suhuf/citations' ||
      pathname.startsWith('/suhuf/annotations')
    ) {
      const input =
        route.request().method() === 'POST'
          ? route.request().postDataJSON()
          : undefined;
      const uuid = input?.passage ?? Number(searchParams.get('uuid'));
      const entry = [tallRecord, second].find((item) => item.id === uuid);
      if (!entry) return route.fulfill({ status: 404, json: {} });
      const language =
        (input?.language ?? searchParams.get('language')) === 'ar'
          ? 'ar'
          : 'en';
      const text = entry[language];
      const annotationSections = {
        explanation: text.explanation,
        benefits: text.lessons.join(' '),
        references: entry.reference,
      };
      const label = `${book.label} ${entry.collections[0].number}`;
      const address = {
        source,
        edition: entry.editions[language],
        kind: 'hadith',
        passage: String(uuid),
      };
      if (pathname === '/suhuf/citations') {
        return route.fulfill({
          json: {
            citation: { address, label },
            uuid,
            title: book.label,
            quotationText: text.text,
            annotationSections,
            files: [],
          },
        });
      }
      const bookmark = pathname.endsWith('/bookmarks');
      const content = input.section
        ? annotationSections[input.section as keyof typeof annotationSections]
        : text.text;
      const match = matchBookAnnotationText(
        content,
        input.selectedText ?? '',
        input.textOffset
      );
      if (!bookmark && match.status !== 'matched')
        return route.fulfill({
          status: 400,
          json: { message: 'Selected words do not match this edition' },
        });
      const annotation: BookAnnotation = {
        ...input,
        ...address,
        _id: String(annotations.length + 1).repeat(24),
        uuid,
        label,
        selectedText:
          match.status === 'matched'
            ? content.slice(match.offset, match.end)
            : '',
        offset: match.status === 'matched' ? match.offset : 0,
        color: 'yellow',
        comment: input.comment ?? '',
        type: bookmark ? 'bookmark' : 'annotation',
        status: 'current',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      };
      annotations.push(annotation);
      return route.fulfill({ status: 201, json: annotation });
    }
    if (pathname === path || pathname === `${path}/config`) {
      if (route.request().method() === 'PATCH') {
        const patch: SuhufConfig = route.request().postDataJSON();
        if (patch.layout) config.layout = { ...config.layout, ...patch.layout };
        if (patch.panels) config.panels = patch.panels;
        if (patch.positions && !holdPositionSaves)
          config.positions = { ...config.positions, ...patch.positions };
        if (patch.readingFiles) {
          const saved = (config.readingFiles ??= {});
          for (const [key, fields] of Object.entries(patch.readingFiles))
            saved[key] = { ...saved[key], ...fields };
        }
      }
      return route.fulfill({
        json: { _id: 'hadith-visual', title: 'Hadith reader', config },
      });
    }
    return Object.hasOwn(fixtures, pathname)
      ? route.fulfill({ json: fixtures[pathname] })
      : route.fallback();
  });

  await page.goto(path, { waitUntil: 'domcontentloaded' });
  const main = page.getByRole('region', { name: 'Left pane', exact: true });
  const mainText = main.getByRole('region', { name: 'Book text' });
  const header = page.getByTestId('suhuf-bottom-panel-header');
  const connection = page
    .getByRole('tabpanel', { name: book.label, exact: true })
    .and(page.locator('[role="tabpanel"]:not([data-suhuf-pane] *)'));
  const connectedText = connection.getByRole('region', { name: 'Book text' });
  async function selectConnection(name: string) {
    const tab = header.getByRole('tab', { name, exact: true });
    if (await tab.isVisible()) {
      await tab.click();
    } else {
      await header
        .getByRole('button', { name: 'More bottom panel tabs' })
        .click();
      await page
        .getByRole('dialog', { name: 'More bottom panel tabs' })
        .getByRole('button', { name, exact: true })
        .click();
    }
  }
  const mainExplanation = mainText.locator(
    'details:has([data-reading-hadith-section="explanation"])'
  );
  const connectedExplanation = connectedText
    .locator('details')
    .filter({ hasText: 'Explanation' });

  await expect(
    mainText.locator('blockquote [data-reading-text]')
  ).toHaveAttribute('lang', 'en');
  await mainText.getByRole('button', { name: 'Read in Arabic' }).click();
  await mainExplanation.locator('summary').click();
  await expect(mainExplanation).toHaveJSProperty('open', false);
  await main.getByRole('button', { name: 'Hadiths', exact: true }).click();
  await main.getByPlaceholder('Search hadiths').fill('fixture');
  await main.getByPlaceholder('Search hadiths').press('Enter');
  await expect
    .poll(
      () => config.readingFiles?.[positionKey(['book', source])]?.hadith?.search
    )
    .toBe('fixture');
  // Return the reading surface to a known offset after the auto-scroll to the accordion.
  await mainText.evaluate((element) => {
    element.scrollTop = 315;
  });
  await expect(
    mainText.getByRole('button', { name: 'القراءة بالإنجليزية' })
  ).toBeInViewport();
  await main.getByRole('tab', { name: other.label, exact: true }).click();
  const mainKey = positionKey(['reading', source, 'surah', 1]);
  await expect.poll(() => config.positions?.[mainKey]?.offset).toBe(315);
  await main.getByRole('tab', { name: book.label, exact: true }).click();
  await expect(mainText).toHaveJSProperty('scrollTop', 315);
  await expect(main.getByPlaceholder('Search hadiths')).toHaveValue('fixture');

  await header.getByRole('button', { name: 'Expand bottom panel' }).click();
  await expect(
    connectedText.locator('blockquote [data-reading-text]')
  ).toHaveAttribute('lang', 'en');
  await expect(connectedExplanation).toHaveJSProperty('open', true);
  await expect(
    connection.getByRole('region', { name: 'Hadith sidebar' })
  ).toHaveCount(0);
  await expect(
    connection.getByRole('navigation', { name: 'Hadith navigation' })
  ).toHaveCount(0);
  const connectionLanguage = connectedText.getByRole('button', {
    name: 'Read in Arabic',
  });
  const beforeScroll = (await connectionLanguage.boundingBox())!;

  await expect(
    connectedText.getByRole('heading', { name: tallRecord.en.title })
  ).toBeVisible();
  const benefits = connectedText
    .locator('details')
    .filter({ hasText: 'Benefits' });
  await benefits.locator('summary').click();
  await expect(benefits).toHaveJSProperty('open', true);
  await connectedText.evaluate((element) => {
    element.scrollTop = 235;
  });
  await expect(connectedText).toHaveJSProperty('scrollTop', 235);
  await expect(connectionLanguage).toBeInViewport();
  expect((await connectionLanguage.boundingBox())!.y).toBeCloseTo(
    beforeScroll.y,
    0
  );
  await header.getByRole('button', { name: 'Collapse bottom panel' }).click();
  const connectionsKey = positionKey(['connections', 'book', source]);
  await expect
    .poll(() => config.positions?.[connectionsKey])
    .toEqual({
      id: `hadith-en-${tallRecord.id}`,
      uuid: tallRecord.id,
      offset: 235,
    });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(
    mainText.locator('blockquote [data-reading-text]')
  ).toHaveAttribute('lang', 'ar');
  await expect(mainText).toHaveJSProperty('scrollTop', 315);
  await expect(mainExplanation).toHaveJSProperty('open', false);
  await expect(main.getByPlaceholder('Search hadiths')).toHaveValue('fixture');
  await header.getByRole('button', { name: 'Expand bottom panel' }).click();
  await expect(
    connectedText.getByRole('heading', { name: tallRecord.en.title })
  ).toBeVisible();
  await expect(
    connectedText.locator('blockquote [data-reading-text]')
  ).toHaveAttribute('lang', 'en');
  await expect(connectedText).toHaveJSProperty('scrollTop', 235);
  await expect(connectedExplanation).toHaveJSProperty('open', true);
  await expect(benefits).toHaveJSProperty('open', true);
  holdPositionSaves = true;
  await connectedText.evaluate((element) => {
    element.scrollTop = 295;
    element.dispatchEvent(new Event('scroll'));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  holdPositionSaves = false;
  await expect(connectedText).toHaveJSProperty('scrollTop', 295);
  await expect(mainText).toHaveJSProperty('scrollTop', 315);
  await selectConnection(other.label);
  await expect(connectedText).toBeHidden();
  await selectConnection(book.label);
  await expect(connectedText).toHaveJSProperty('scrollTop', 295);

  await header.getByRole('button', { name: 'Collapse bottom panel' }).click();
  await main.getByRole('button', { name: 'Hadiths', exact: true }).click();
  await mainText.getByRole('button', { name: 'القراءة بالإنجليزية' }).click();
  await mainText.getByText('Source references', { exact: true }).click();
  await expect(
    mainText.getByText('Sahih al-Bukhari · Vol. 1, p. 12, hadith 18')
  ).toBeVisible();
  await expect(mainText.getByText(tallRecord.reference)).toHaveCount(0);
  await mainText.getByText('Source references', { exact: true }).click();
  await mainExplanation.locator('summary').click();
  const excerpt = 'Explanation paragraph 14';
  const explanationText = mainExplanation.locator('[data-reading-text]');
  async function selectWords(
    locator: typeof mainText,
    words: string,
    last = false
  ) {
    await locator.evaluate(
      (element, { selected, last }) => {
        const node = element.firstChild as Text;
        const start = last
          ? node.data.lastIndexOf(selected)
          : node.data.indexOf(selected);
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, start + selected.length);
        const viewport = element.closest('[aria-label="Book text"]')!;
        viewport.scrollTop +=
          range.getBoundingClientRect().top -
          viewport.getBoundingClientRect().top -
          50;
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      },
      { selected: words, last }
    );
  }
  function visibleMark(words: string, kind: 'highlight' | 'comment') {
    return page.evaluate(
      ({ selected, type }) =>
        [...CSS.highlights.entries()].flatMap(([name, ranges]) =>
          name.endsWith(`-${type}`)
            ? [...ranges].flatMap((range) => {
                const viewport = range.startContainer.parentElement?.closest(
                  '[aria-label="Book text"]'
                );
                if (!viewport || range.toString() !== selected) return [];
                const bounds = viewport.getBoundingClientRect();
                const rect = range.getBoundingClientRect();
                return [
                  {
                    visible:
                      rect.height > 0 &&
                      rect.top >= bounds.top &&
                      rect.bottom <= bounds.bottom,
                    scrollTop: viewport.scrollTop,
                    rangeTop: rect.top - bounds.top,
                    rangeBottom: rect.bottom - bounds.bottom,
                  },
                ];
              })
            : []
        ),
      { selected: words, type: kind }
    );
  }
  await main.getByRole('button', { name: 'Highlight text' }).click();
  await selectWords(explanationText, excerpt);
  await expect
    .poll(() => annotations[0])
    .toMatchObject({
      uuid: record.id,
      section: 'explanation',
      selectedText: excerpt,
    });
  await expect
    .poll(() => visibleMark(excerpt, 'highlight'))
    .toContainEqual(expect.objectContaining({ visible: true }));
  await mainExplanation.locator('summary').click();
  await expect.poll(() => visibleMark(excerpt, 'highlight')).toEqual([]);
  await main.getByRole('button', { name: 'Highlights', exact: true }).click();
  const savedHighlight = main.getByRole('button', {
    name: new RegExp(`^${book.label}.*${excerpt}`),
  });
  await savedHighlight.click();
  await expect(mainExplanation).toHaveJSProperty('open', true);
  await expect
    .poll(() => visibleMark(excerpt, 'highlight'))
    .toContainEqual(expect.objectContaining({ visible: true }));

  const mainBenefits = mainText
    .locator('details')
    .filter({ hasText: 'Benefits' });
  await mainBenefits.locator('summary').click();
  await main.getByRole('button', { name: 'Add a comment' }).click();
  const benefit = tallRecord.en.lessons[1];
  await selectWords(mainBenefits.getByText(benefit, { exact: true }), benefit);
  await page
    .getByRole('textbox', { name: 'Private comment' })
    .fill('Discuss this benefit');
  await page.getByRole('button', { name: 'Save comment' }).click();
  await expect
    .poll(() => annotations[1])
    .toMatchObject({
      uuid: record.id,
      section: 'benefits',
      selectedText: benefit,
      comment: 'Discuss this benefit',
    });
  await mainBenefits.locator('summary').click();
  await main.getByRole('button', { name: 'Comments', exact: true }).click();
  await main.getByRole('button', { name: /Discuss this benefit/ }).click();
  await expect(mainBenefits).toHaveJSProperty('open', true);
  await expect
    .poll(() => visibleMark(benefit, 'comment'))
    .toContainEqual(expect.objectContaining({ visible: true }));

  await main.getByRole('button', { name: 'Next hadith' }).click();
  await main.getByRole('button', { name: 'Bookmark passage' }).click();
  await expect
    .poll(() => annotations[2])
    .toMatchObject({ uuid: second.id, type: 'bookmark' });
  await main.getByRole('button', { name: 'Previous hadith' }).click();
  await main.getByRole('button', { name: 'Bookmarks', exact: true }).click();
  await main
    .getByRole('button', { name: `${book.label} 52`, exact: true })
    .click();
  await expect(
    mainText.getByRole('heading', { name: second.en.title })
  ).toBeInViewport();
  await expect(mainText).toHaveJSProperty('scrollTop', 0);
  await expect(
    main.getByRole('button', { name: 'Remove bookmark' })
  ).toBeVisible();

  await main.getByRole('button', { name: 'Highlight text' }).click();
  const narration = mainText.locator('blockquote [data-reading-text]');
  await selectWords(narration, en.text, true);
  await expect
    .poll(() => annotations[3])
    .toMatchObject({
      uuid: second.id,
      selectedText: en.text,
      textOffset: 39 * (en.text.length + 1),
    });
  const markedOffset = await mainText.evaluate((element) => element.scrollTop);
  await main.getByRole('button', { name: 'Previous hadith' }).click();
  await main.getByRole('button', { name: 'Next hadith' }).click();
  await mainText.evaluate((element, offset) => {
    element.scrollTop = offset;
  }, markedOffset);
  await expect
    .poll(() => visibleMark(en.text, 'highlight'))
    .toContainEqual(expect.objectContaining({ visible: true }));
  await mainText.evaluate((element) => {
    element.scrollTop = 0;
  });
  await main.getByRole('button', { name: 'Highlights', exact: true }).click();
  await main
    .getByRole('button', {
      name: new RegExp(`^${book.label} 52 .*English text`),
    })
    .click();
  await expect
    .poll(() => visibleMark(en.text, 'highlight'))
    .toContainEqual(expect.objectContaining({ visible: true }));
  await expect
    .poll(() => mainText.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(1000);
  await header.getByRole('button', { name: 'Expand bottom panel' }).click();
  const connectionNarration = connectedText.locator(
    'blockquote [data-reading-text]'
  );
  await expect(narration).toHaveCSS('font-size', '20px');
  await expect(explanationText).toHaveCSS('font-size', '20px');
  await expect(connectionNarration).toHaveCSS('font-size', '14px');
  await main.getByRole('button', { name: 'Increase text size' }).click();
  await expect(narration).toHaveCSS('font-size', '22px');
  await expect(explanationText).toHaveCSS('font-size', '22px');
  await expect(connectionNarration).toHaveCSS('font-size', '14px');
  const connectionMenu = page.getByRole('button', {
    name: 'Connection reading controls',
  });
  if (info.project.name === 'mobile') await connectionMenu.click();
  else await expect(connectionMenu).toBeHidden();
  const connectionTools = page.getByRole('navigation', {
    name: 'Connection reading tools',
  });
  await expect(connectionTools.getByText('#52', { exact: true })).toHaveCount(
    0
  );
  await connectionTools
    .getByRole('button', { name: 'Increase text size' })
    .click();
  await expect(connectionNarration).toHaveCSS('font-size', '16px');
  await expect(narration).toHaveCSS('font-size', '22px');
});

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
    const workspace: { _id: string; title: string; config: SuhufConfig } = {
      _id: 'hadith-visual',
      title: 'Hadith reader',
      config: {
        panels: [
          {
            direction: 'left',
            active: true,
            fileType: 'reading',
            source,
            tabs: [{ id: `book:${source}`, fileType: 'reading', source }],
            activeTabId: `book:${source}`,
          },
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
              activeTabId: 'book:indopak',
              tabs: [
                {
                  id: 'book:indopak',
                  fileType: 'reading',
                  source: 'indopak',
                },
              ],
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
      if (
        pathname === `${path}/config` &&
        route.request().method() === 'PATCH'
      ) {
        const patch: SuhufConfig = route.request().postDataJSON();
        const saved = (workspace.config.readingFiles ??= {});
        for (const [key, fields] of Object.entries(patch.readingFiles ?? {}))
          saved[key] = { ...saved[key], ...fields };
        return route.fulfill({ json: workspace });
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
    const passage = reader.locator('blockquote [data-reading-text]');
    await expect(passage).toHaveText(en.text, { timeout: 25_000 });
    await expect(passage).toHaveAttribute('lang', 'en');
    await expect(passage).toHaveCSS('font-size', '20px');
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
    const reference = reader.getByText(
      'Source references unavailable in English.'
    );
    await expect(
      reader.getByText(record.reference, { exact: true })
    ).toHaveCount(0);
    await expect(reference).toHaveCSS('font-size', '20px');
    await expect(reference).toBeVisible();
    const fontSize = (element: Element) =>
      Number.parseFloat(getComputedStyle(element).fontSize);
    const originalHeadingSize = await heading.evaluate(fontSize);
    const explanationHeading = reader.getByText('Explanation', { exact: true });
    await expect(explanationHeading).toHaveCSS(
      'font-size',
      `${originalHeadingSize}px`
    );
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
    await expect(passage).toHaveCSS('font-size', '22px');
    await expect(explanation).toHaveCSS('font-size', '22px');
    await expect(explanationHeading).toHaveCSS('font-size', '26.4px');
    await reader.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    expect((await navigation.boundingBox())?.y).toBe(navTop);
    await expect(
      navigation.getByRole('button', { name: 'Next hadith' })
    ).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Decrease text size' }).click();
    await expect(passage).toHaveCSS('font-size', '20px');
    await navigation.getByRole('button', { name: 'Next hadith' }).click();
    await expect(
      reader.getByRole('heading', { name: 'Hadith fixture 2' })
    ).toBeVisible();
    await navigation.getByRole('button', { name: 'Previous hadith' }).click();
    await expect(heading).toBeVisible();
    await reader.getByRole('button', { name: /Also in al-Nawawi/ }).click();
    await expect(passage).toHaveText(alternative.en.text);
    await expect(
      reader.getByText('Explanation unavailable in English.')
    ).toBeVisible();
    await expect(reader.locator('article')).not.toContainText(
      /\p{Script=Arabic}/u
    );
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
    await expect(passage).toHaveCSS('font-size', '24px');
    await expect(reader.getByText('Explanation', { exact: true })).toHaveCount(
      0
    );
    await expect(
      reader.getByText('Source references', { exact: true })
    ).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(
          async () =>
            (await document.fonts.load('24px Amiri', 'نص الحديث')).length
        )
      )
      .toBeGreaterThan(0);
    await reader.screenshot({
      path: info.outputPath('hadith-book-arabic.png'),
    });
    await reader.getByRole('button', { name: 'القراءة بالإنجليزية' }).click();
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
      name: /Da‘if.*English is pending/,
    });
    await expect(weakRow).toBeAttached();
    const reason = weakRow.getByText(
      'English is pending for this Arabic revision.'
    );
    await expect(reason).toHaveCSS('color', secondaryColor);
    await expect(weakRow.getByText(pending.ar.title)).toHaveCount(0);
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
    await expect(
      reader.getByRole('button', { name: /Read in Arabic|القراءة بالإنجليزية/ })
    ).toHaveCount(0);
    await expect(passage).toHaveAttribute('lang', 'ar');
    await expect(reader.getByText('ضعيف', { exact: true })).toBeVisible();
    if (info.project.name === 'mobile') await rail.click();
    await expect(
      sidebar.getByRole('button', { name: new RegExp(pending.ar.title) })
    ).toHaveAttribute('aria-current', 'true');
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
