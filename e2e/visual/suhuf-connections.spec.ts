import { expect, test, type Locator, type Page } from '@playwright/test';
import { createNameSearch } from '../../packages/platform/core/src/nameSearch';
import { hadithCollectionIds } from '../../packages/platform/core/src/reading/hadithCatalog';
import type { SuhufConfig } from '../../packages/suhuf/src/types';
import type { QuranReadingPreferences } from '../../packages/suhuf/src/services/suhuf.service';
import { positionKey } from '../../packages/suhuf/src/workspace/workspacePositionKey';
import { readingFileKey } from '../../packages/suhuf/src/workspace/workspaceTabs';
import {
  documentCitations,
  type DocumentNode,
  type NativeDocument,
} from '../../packages/platform/core/src/nativeDocument';

test.setTimeout(60_000);

test('scales headings, plain text and formatted text in document Connections', async ({
  page,
  hasTouch,
}) => {
  const fileId = 'b'.repeat(24);
  await setup(
    page,
    'light',
    {
      panels: [{ direction: 'left', active: true, fileType: 'none' }],
      layout: {
        isBottomTabOpen: true,
        bottomTab: `file:${fileId}`,
        connectionTabs: [
          { kind: 'file', source: fileId, name: 'Reading notes' },
        ],
      },
    },
    true,
    {
      schemaVersion: 1,
      revision: 1,
      content: {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { id: 'ed0bec29-6b26-499e-ab8c-d91c23b20916', level: 1 },
            content: [{ type: 'text', text: 'Study heading' }],
          },
          {
            type: 'paragraph',
            attrs: { id: '46e336f7-57ae-4b58-88df-239400a78e68' },
            content: [
              { type: 'text', text: 'Plain text ' },
              {
                type: 'text',
                text: 'Large text',
                marks: [{ type: 'textStyle', attrs: { fontSize: 32 } }],
              },
            ],
          },
        ],
      },
    }
  );
  const document = page.getByRole('document', { name: 'Saved document text' });
  const heading = document.getByRole('heading', { name: 'Study heading' });
  const paragraph = document.locator('p');
  const large = document.getByText('Large text', { exact: true });
  const sizes = async () =>
    Promise.all(
      [heading, paragraph, large].map((node) =>
        node.evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize)
        )
      )
    );
  await expect(large).toHaveCSS('font-size', '25.6px');
  const before = await sizes();
  if (hasTouch)
    await page
      .getByRole('button', { name: 'Connection reading controls' })
      .click();
  await page.getByRole('button', { name: 'Increase text size' }).click();
  await expect(large).toHaveCSS('font-size', '28.8px');
  const after = await sizes();
  before.forEach((value, index) =>
    expect(after[index] / value).toBeCloseTo(90 / 80)
  );
});

test('searches the Library and waits for workspace marks before showing tafsir', async ({
  page,
}) => {
  await setup(page, 'dark', {
    layout: {
      leftTab: 'library',
      isLeftTabOpen: true,
      sidebarWidth: 230,
      isBottomTabOpen: false,
    },
    panels: [{ direction: 'left', active: true, fileType: 'none' }],
  });
  const library = page.getByRole('region', { name: 'Library sidebar' });
  const searchButton = library.getByRole('button', { name: 'Search Library' });
  const search = library.getByRole('textbox', { name: 'Search Library' });
  await expect(search).toHaveCount(0);
  await searchButton.click();
  await expect(search).toBeFocused();
  await expect(library.getByRole('heading', { name: 'Library' })).toHaveCount(
    0
  );
  await search.fill('  ibN ');
  await expect(
    library.getByRole('button', { name: 'Arabic Quran' })
  ).toHaveCount(0);
  await expect(
    library.getByRole('button', { name: 'Ibn Kathir' })
  ).toBeVisible();
  await search.fill('no matching book');
  await expect(library.getByText('No matching results')).toBeVisible();
  await library.getByRole('button', { name: 'Clear search' }).click();
  await expect(
    library.getByRole('button', { name: 'Arabic Quran' })
  ).toBeVisible();
  await search.fill('ibn');
  await library.getByRole('button', { name: 'Close library search' }).click();
  await expect(searchButton).toBeFocused();
  await expect(
    library.getByRole('button', { name: 'Arabic Quran' })
  ).toBeVisible();
  await searchButton.click();
  await search.fill('ibn');

  const gate = Promise.withResolvers<void>();
  const bookmarks = Promise.withResolvers<void>();
  await page.route('**/suhuf/annotations?**', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('workspaceId')).toBe('connections');
    expect(params.get('source')).toBe('ibn-kathir');
    await gate.promise;
    if (params.has('type')) await bookmarks.promise;
    return route.fulfill({
      json: {
        items: params.has('type')
          ? []
          : [
              {
                _id: 'a'.repeat(24),
                source: 'ibn-kathir',
                edition: 'fixture-edition',
                kind: 'commentary',
                passage: '1',
                uuid: 1,
                label: 'Ibn Kathir · 1:1–1:3',
                selectedText: 'Commentary',
                textOffset: 0,
                offset: 0,
                color: 'yellow',
                status: 'current',
                comment: 'Compare the wording',
              },
              {
                _id: 'b'.repeat(24),
                source: 'ibn-kathir',
                edition: 'fixture-edition',
                kind: 'commentary',
                passage: '1',
                uuid: 1,
                label: 'Ibn Kathir · 1:1–1:3',
                selectedText: 'fixture',
                textOffset: 11,
                offset: 11,
                color: 'yellow',
                status: 'current',
                comment: '',
              },
            ],
        nextCursor: null,
      },
    });
  });
  await library.getByRole('button', { name: 'Ibn Kathir' }).click();
  await expect(search).toHaveCount(0);
  try {
    await expect(
      page.getByRole('status', { name: 'Loading reading annotations' })
    ).toBeVisible();
    await expect(page.getByRole('region', { name: 'Book text' })).toHaveCount(
      0
    );
    const firstMarks = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname === '/suhuf/annotations' && !url.searchParams.has('type')
      );
    });
    gate.resolve();
    await firstMarks;
    await expect(page.getByRole('region', { name: 'Book text' })).toHaveCount(
      0
    );
  } finally {
    gate.resolve();
    bookmarks.resolve();
  }
  await expect(
    page.getByRole('button', { name: /Open comment on/ })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /Delete highlight on/ })
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...CSS.highlights.keys()]
          .filter((key) => key.startsWith('suhuf-'))
          .map((key) => key.split('-').at(-1))
          .sort()
      )
    )
    .toEqual(['comment', 'highlight']);
});

async function expectConnectionPickerContained(
  picker: Locator,
  actionLabel: string
) {
  const bounds = (await picker.boundingBox())!;
  const tabs = (await picker
    .getByRole('tablist', { name: 'Connection categories' })
    .boundingBox())!;
  const action = (await picker
    .getByRole('button', { name: actionLabel })
    .boundingBox())!;
  const results = (await picker.getByRole('tabpanel').boundingBox())!;
  const viewport = await picker.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  expect(bounds.x).toBeGreaterThanOrEqual(-1);
  expect(bounds.y).toBeGreaterThanOrEqual(-1);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height + 1);
  expect(tabs.y + tabs.height).toBeLessThanOrEqual(action.y + 1);
  expect(results.y + results.height).toBeLessThanOrEqual(action.y + 1);
  expect(action.y + action.height).toBeLessThanOrEqual(
    bounds.y + bounds.height + 1
  );
  expect(
    await picker.evaluate(
      (element) => element.scrollWidth <= element.clientWidth + 1
    )
  ).toBe(true);
}

async function setup(
  page: Page,
  mode: string,
  savedConfig?: SuhufConfig,
  enableCitations = false,
  initialDocument?: NativeDocument,
  citationMatches?: {
    id: string;
    name: string;
    blockId: string;
    excerpt?: string;
  }[]
) {
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    mode
  );
  const config: SuhufConfig = savedConfig ?? {
    layout: { isBottomTabOpen: false },
    panels: [
      {
        activeTabId: 'book:indopak',
        tabs: [{ id: 'book:indopak', fileType: 'reading', source: 'indopak' }],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'indopak',
      },
    ],
  };
  let revision = 0;
  let bottomRequests = 0;
  let folderRequests = 0;
  let documentCreates = 0;
  let rejectNextPanelSave = false;
  let failText = false;
  let textGate: Promise<void> | undefined;
  let preferences: QuranReadingPreferences = {};
  const archive = {
    _id: 'a'.repeat(24),
    name: 'Archive',
    type: 'folder',
    path: 'my-files/Research/Archive',
    empty: false,
  };
  const notes = {
    _id: 'b'.repeat(24),
    name: 'Reading notes',
    type: 'file',
    fileFormat: 'document',
    path: `${archive.path}/Reading notes`,
  };
  const blockId = '3e497128-bfb2-46fb-915e-12efcb564ab1';
  let savedDocument: NativeDocument = initialDocument ?? {
    schemaVersion: 1,
    revision: 0,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { id: blockId },
          content: [{ type: 'text', text: 'My reflection' }],
        },
      ],
    },
  };
  const books = [
    {
      uuid: 'indopak',
      label: 'Arabic Quran',
      order: 1,
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'quran_core',
        resourceId: 1,
      },
    },
    {
      uuid: 'sahih',
      label: 'Saheeh International',
      order: 2,
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'translations',
        resourceId: 20,
      },
    },
    {
      uuid: 'ibn-kathir',
      label: 'Ibn Kathir',
      order: 3,
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'tafsirs',
        resourceId: 169,
      },
    },
  ];
  const responses: Record<string, unknown> = {
    '/auth/csrf': { csrfToken: 'connections-test-token' },
    '/user': {
      _id: 'reader',
      firstname: 'Study',
      lastname: 'Reader',
      roles: ['user'],
    },
    '/windows': [
      {
        _id: 'window',
        type: 'Suhuf',
        typeId: { _id: 'connections', title: 'Study' },
      },
    ],
    '/windows/sada': { open: false },
    '/suhuf/annotations': { items: [], nextCursor: null },
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    '/resources': [],
    '/books': books,
    '/books/surahs': [
      {
        _id: 'opening',
        uuid: 1,
        name: 'Al-Fatihah',
        transliteration: 'Al-Fatihah',
        meaning: 'The Opening',
        totalAyat: 7,
      },
    ],
    '/books/juz': [],
    '/books/quran-structure': {},
    '/books/quran-recitations': [],
  };
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({
      json: { apiOrigin: 'http://localhost:4005', wakeUpEnabled: false },
    })
  );
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('http://localhost:4005/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (!enableCitations && pathname === '/suhuf/citations') {
      const source = searchParams.get('source') ?? 'indopak';
      const uuid = Number(searchParams.get('uuid'));
      const title =
        books.find((book) => book.uuid === source)?.label ?? 'Quran';
      return route.fulfill({
        json: {
          citation: {
            address: {
              source,
              edition: 'fixture-edition',
              kind: source === 'ibn-kathir' ? 'commentary' : 'ayah',
              passage: String(uuid),
            },
            label: `${title} · 1:${uuid}`,
          },
          uuid,
          title,
          quotationText:
            source === 'ibn-kathir'
              ? '<p>Commentary fixture.</p>'
              : 'Source passage.',
          files: [],
        },
      });
    }
    if (enableCitations && /^\/suhuf\/files\/[^/]+\/workspace$/.test(pathname))
      return route.fulfill({ json: null });
    if (
      enableCitations &&
      pathname === '/resources' &&
      route.request().method() === 'POST'
    ) {
      const { name, path } = route.request().postDataJSON();
      documentCreates++;
      savedDocument = {
        schemaVersion: 1,
        revision: 0,
        content: {
          type: 'doc',
          content: [{ type: 'paragraph', attrs: { id: blockId } }],
        },
      };
      return route.fulfill({
        status: 201,
        json: { ...notes, name, path: `${path}/${name}` },
      });
    }
    if (enableCitations && pathname === '/suhuf/citations') {
      const match = documentCitations(savedDocument.content)[0];
      const reference = searchParams.get('source') === 'quran-reference';
      return route.fulfill({
        json: {
          citation: {
            address: reference
              ? { kind: 'quran-reference', surah: 1, ayah: 1 }
              : {
                  source: 'indopak',
                  edition: 'fixture-edition',
                  kind: 'ayah',
                  passage: '1',
                },
            label: reference ? 'Quran · 1:1' : 'Arabic Quran · 1:1',
          },
          uuid: 1,
          title: reference ? 'Quran' : 'Arabic Quran',
          files:
            citationMatches ??
            (match
              ? [{ id: notes._id, name: notes.name, blockId: match.blockId }]
              : []),
        },
      });
    }
    if (enableCitations && pathname === `/resources/${notes._id}/content`) {
      if (route.request().method() === 'PATCH') {
        const draft: NativeDocument = route.request().postDataJSON();
        savedDocument = { ...draft, revision: draft.revision + 1 };
      }
      return route.fulfill({ json: savedDocument });
    }
    if (enableCitations && pathname === `/resources/${notes._id}/backlinks`)
      return route.fulfill({ json: [] });
    if (pathname === '/resources') folderRequests += 1;
    if (pathname === '/resources/search') {
      const search = createNameSearch(searchParams.get('q') ?? '');
      return route.fulfill({
        json: {
          hasMore: false,
          matches: search.filter([archive, notes], ({ name }) => [name]),
        },
      });
    }
    if (pathname === '/resources' && searchParams.get('path') === archive.path)
      return route.fulfill({
        json: [
          {
            _id: notes._id,
            name: notes.name,
            type: notes.type,
            fileFormat: notes.fileFormat,
          },
        ],
      });
    if (pathname === '/suhuf/quran-reading-preferences') {
      if (route.request().method() === 'PATCH') {
        const patch: QuranReadingPreferences = route.request().postDataJSON();
        preferences = {
          ...preferences,
          ...patch,
          readingTextScale: {
            ...preferences.readingTextScale,
            ...patch.readingTextScale,
          },
          connectionTextScale: {
            ...preferences.connectionTextScale,
            ...patch.connectionTextScale,
          },
        };
      }
      return route.fulfill({ json: preferences });
    }
    if (pathname === '/suhuf/connections/config') {
      const patch = route.request().postDataJSON();
      if (patch.panels && rejectNextPanelSave) {
        rejectNextPanelSave = false;
        return route.fulfill({
          status: 409,
          json: { message: 'Could not open Document. Try again.' },
        });
      }
      if (patch.layout) config.layout = { ...config.layout, ...patch.layout };
      if (patch.positions)
        config.positions = { ...config.positions, ...patch.positions };
      if (patch.connectionTargets)
        config.connectionTargets = {
          ...config.connectionTargets,
          ...patch.connectionTargets,
        };
      if (patch.connectionHistory)
        config.connectionHistory = patch.connectionHistory;
      if (patch.readingFiles) {
        const saved = (config.readingFiles ??= {});
        for (const [key, fields] of Object.entries(patch.readingFiles))
          saved[key] = { ...saved[key], ...fields };
      }
      if (patch.panels) config.panels = patch.panels;
      if (patch.layout?.connectionTabs) revision += 1;
      return route.fulfill({
        json: {
          _id: 'connections',
          title: 'Study',
          config,
          tabsRevision: revision,
        },
      });
    }
    if (pathname === '/suhuf/connections')
      return route.fulfill({
        json: {
          _id: 'connections',
          title: 'Study',
          config,
          tabsRevision: revision,
        },
      });
    if (pathname === '/books/ibn-kathir') {
      const data = [
        { uuid: 1, endUuid: 3 },
        { uuid: 4, endUuid: 7 },
      ].map(({ uuid, endUuid }) => ({
        _id: String(uuid),
        uuid,
        surahId: 'opening',
        ayahNumber: uuid,
        passage: {
          uuid,
          ayahNumber: uuid,
          divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
          starts: [],
        },
        content: {
          text: `<p>Commentary fixture for ayat ${uuid} to ${endUuid}.</p>`,
          tafsir: {
            from: `1:${uuid}`,
            to: `1:${endUuid}`,
            endUuid,
            passageId: uuid,
          },
        },
      }));
      return route.fulfill({
        json: {
          data,
          hasNext: false,
          hasPrevious: false,
          nextCursor: null,
          prevCursor: null,
          anchorUuid: Number(searchParams.get('atUuid')) >= 4 ? 4 : 1,
        },
      });
    }
    if (pathname === '/books/indopak' || pathname === '/books/sahih') {
      if (pathname === '/books/sahih') {
        bottomRequests += 1;
        await textGate;
        if (failText)
          return route.fulfill({
            status: 503,
            json: { message: 'Retry text' },
          });
      }
      const start = Number(searchParams.get('afterUuid')) + 1 || 1;
      const end = Math.min(80, start + 39);
      const data = Array.from({ length: end - start + 1 }, (_, index) => {
        const uuid = start + index;
        return {
          _id: String(uuid),
          uuid,
          surahId: 'opening',
          ayahNumber: uuid,
          surahStart: uuid === 1,
          passage: {
            uuid,
            ayahNumber: uuid,
            divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
            starts: [],
          },
          content: {
            footnotes:
              pathname === '/books/sahih' && uuid === 1
                ? [
                    {
                      id: 1,
                      marker: '1',
                      offset: 0,
                      text: 'Fixture translator footnote. '.repeat(20),
                    },
                  ]
                : undefined,
            text:
              pathname === '/books/sahih'
                ? `Translation fixture for ayah ${uuid}.`
                : 'نص للاختبار',
          },
        };
      });
      return route.fulfill({
        json: {
          data,
          hasNext: end < 80,
          hasPrevious: start > 1,
          nextCursor: end,
          prevCursor: start,
          anchorUuid: Number(searchParams.get('atUuid')) || start,
        },
      });
    }
    return route.fulfill({ json: responses[pathname] ?? {} });
  });
  await page.goto('/suhuf/connections');
  return {
    config,
    savedDocument: () => savedDocument,
    documentCreates: () => documentCreates,
    rejectPanelSave: () => {
      rejectNextPanelSave = true;
    },
    preferences: () => preferences,
    bottomRequests: () => bottomRequests,
    folderRequests: () => folderRequests,
    failText: (value: boolean) => {
      failText = value;
    },
    pauseText: () => {
      let release!: () => void;
      textGate = new Promise<void>((resolve) => {
        release = resolve;
      });
      return () => {
        textGate = undefined;
        release();
      };
    },
  };
}

test('groups citing Document matches and navigates them in Connections', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const fileId = 'b'.repeat(24);
  const firstBlock = '3e497128-bfb2-46fb-915e-12efcb564ab1';
  const secondBlock = '00000000-0000-4000-8000-000000000002';
  const state = await setup(
    page,
    'dark',
    undefined,
    true,
    {
      schemaVersion: 1,
      revision: 1,
      content: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            attrs: { id: firstBlock },
            content: [{ type: 'text', text: 'First study point' }],
          },
          {
            type: 'paragraph',
            attrs: { id: secondBlock },
            content: [{ type: 'text', text: 'Second study point' }],
          },
        ],
      },
    },
    [
      {
        id: fileId,
        name: 'Reading notes',
        blockId: firstBlock,
        excerpt: 'First study point',
      },
      {
        id: fileId,
        name: 'Reading notes',
        blockId: secondBlock,
        excerpt: 'Second study point',
      },
    ]
  );
  const words = page
    .getByRole('region', { name: 'Left pane' })
    .locator('[data-reading-ayah="1"] [data-reading-text]')
    .first();
  await expect(words).toBeVisible();
  await words.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const chooser = page.getByRole('dialog', { name: 'Passage connections' });
  await chooser.getByRole('tab', { name: 'Files' }).click();
  const file = chooser.getByRole('button', { name: /Reading notes/ });
  await expect(file).toContainText('2 matches');
  await file.click();
  const header = page.getByTestId('suhuf-bottom-panel-header');
  await expect(header.getByText('1 of 2')).toBeVisible();
  await expect(
    header.getByRole('button', { name: 'Previous connection match' })
  ).toBeDisabled();
  const document = page.getByRole('document', { name: 'Saved document text' });
  await expect(document).toContainText('First study point');
  await header.getByRole('button', { name: 'Next connection match' }).click();
  await expect(header.getByText('2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Toggle history sidebar' }).click();
  const history = page.getByRole('complementary', {
    name: 'Connections history',
  });
  await expect(history).toBeVisible();
  const historyBox = (await history.boundingBox())!;
  const overlayBox = (await page.getByLabel('History overlay').boundingBox())!;
  const workspaceBox = (await page
    .getByRole('region', { name: 'Left pane' })
    .boundingBox())!;
  const connectionsBox = (await page
    .getByTestId('suhuf-bottom-panel-header')
    .boundingBox())!;
  expect(historyBox.y).toBeLessThanOrEqual(workspaceBox.y);
  expect(historyBox.y + historyBox.height).toBeGreaterThan(connectionsBox.y);
  expect(historyBox.x + historyBox.width).toBeCloseTo(
    overlayBox.x + overlayBox.width
  );
  await expect(
    history.getByRole('button', { name: /Reading notes/ })
  ).toHaveCount(2);
  await history.getByRole('button', { name: 'Back in Connections' }).click();
  await expect(header.getByText('1 of 2')).toBeVisible();
  await history.getByRole('button', { name: 'Forward in Connections' }).click();
  await expect(header.getByText('2 of 2')).toBeVisible();
  await expect.poll(() => state.config.connectionHistory?.cursor).toBe(1);
  await history.getByRole('button', { name: 'Close history' }).click();
  await expect(history).toBeHidden();
  await expect(
    header.getByRole('button', { name: 'Next connection match' })
  ).toBeDisabled();
  await expect
    .poll(() =>
      Object.values(state.config.connectionTargets ?? {}).some(
        (target) => target.kind === 'file' && target.blockId === secondBlock
      )
    )
    .toBe(true);
  await header
    .getByRole('button', { name: 'Previous connection match' })
    .click();
  await expect(header.getByText('1 of 2')).toBeVisible();
  await expect
    .poll(() =>
      Object.values(state.config.connectionTargets ?? {}).some(
        (target) => target.kind === 'file' && target.blockId === firstBlock
      )
    )
    .toBe(true);
  await header.getByRole('button', { name: 'Next connection match' }).click();
  await expect(header.getByText('2 of 2')).toBeVisible();
  await expect(header).toHaveScreenshot('connection-matches-header.png');
  await info.attach('connection-match-navigation', {
    body: await page.screenshot({
      path: info.outputPath('connection-match-navigation.png'),
    }),
    contentType: 'image/png',
  });
  await header
    .getByRole('button', { name: 'Close connection matches' })
    .click();
  await expect(header.getByText('2 of 2')).toHaveCount(0);
  await expect(document).toContainText('Second study point');
  const savedHistoryCount = state.config.connectionHistory?.entries.length;
  expect(savedHistoryCount).toBeGreaterThanOrEqual(2);
  await page.reload();
  await page.getByRole('button', { name: 'Toggle history sidebar' }).click();
  const restoredHistory = page.getByRole('complementary', {
    name: 'Connections history',
  });
  await expect(
    restoredHistory.getByRole('button', { name: /Reading notes/ })
  ).toHaveCount(savedHistoryCount!);
  await restoredHistory
    .getByRole('button', { name: 'Back in Connections' })
    .click();
  await expect(
    page.getByTestId('suhuf-bottom-panel-header').getByText('1 of 2')
  ).toBeVisible();
});

test('annotation controls remain clickable beyond the book text margin', async ({
  page,
}) => {
  await setup(page, 'dark', {
    layout: { isBottomTabOpen: false },
    panels: [
      {
        activeTabId: 'book:ibn-kathir',
        tabs: [
          {
            id: 'book:ibn-kathir',
            fileType: 'reading',
            source: 'ibn-kathir',
          },
        ],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'ibn-kathir',
      },
    ],
  });
  await page.route('http://localhost:4005/suhuf/annotations**', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            _id: 'a'.repeat(24),
            source: 'ibn-kathir',
            edition: 'fixture-edition',
            kind: 'commentary',
            passage: '1',
            uuid: 1,
            label: 'Ibn Kathir · 1:1',
            selectedText: 'Commentary',
            textOffset: 0,
            color: 'yellow',
            comment: 'Check this interpretation.',
            offset: 0,
            status: 'current',
          },
        ],
        nextCursor: null,
      },
    })
  );
  await page.reload();
  const pane = page.getByRole('region', { name: 'Left pane' });
  const comment = pane.getByRole('button', { name: /Open comment on/ });
  await expect(comment).toBeVisible();
  await expect
    .poll(() =>
      comment.evaluate((button) => {
        const rect = button.getBoundingClientRect();
        const flow = button.closest('[data-reading-flow]')!;
        const x = rect.left + 2;
        const y = rect.top + rect.height / 2;
        return (
          x < flow.getBoundingClientRect().left &&
          button.contains(document.elementFromPoint(x, y))
        );
      })
    )
    .toBe(true);
  await comment.click({ position: { x: 2, y: 10 } });
  await expect(
    page.getByRole('dialog', { name: 'Book comment' })
  ).toContainText('Check this interpretation.');
});

test('reader annotation lists stay scoped to the open book', async ({
  page,
}) => {
  const books = [
    {
      source: 'sahih',
      label: 'Saheeh International',
      uuid: 3,
      name: 'Translation',
    },
    { source: 'ibn-kathir', label: 'Ibn Kathir', uuid: 4, name: 'Tafsir' },
  ];
  await setup(
    page,
    'dark',
    {
      layout: { isBottomTabOpen: false, isSplit: true },
      panels: [
        {
          activeTabId: 'book:sahih',
          tabs: [{ id: 'book:sahih', fileType: 'reading', source: 'sahih' }],
          direction: 'left',
          active: true,
          fileType: 'reading',
          source: 'sahih',
        },
        {
          activeTabId: 'book:ibn-kathir',
          tabs: [
            {
              id: 'book:ibn-kathir',
              fileType: 'reading',
              source: 'ibn-kathir',
            },
          ],
          direction: 'right',
          active: false,
          fileType: 'reading',
          source: 'ibn-kathir',
        },
      ],
    },
    true
  );
  const annotations = books.flatMap((book, index) =>
    ['Comments', 'Highlights', 'Bookmarks'].map((mode, offset) => ({
      ...book,
      _id: String(index * 3 + offset + 1).repeat(24),
      label: `${book.label} · 1:${book.uuid}`,
      edition: 'annotation-fixture',
      kind: 'ayah',
      passage: String(book.uuid),
      selectedText: mode === 'Bookmarks' ? '' : `${book.name} ${mode} text`,
      comment: mode === 'Comments' ? `${book.name} note` : '',
      type: mode === 'Bookmarks' ? 'bookmark' : 'annotation',
      offset: 0,
      color: 'yellow',
      status: 'current',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }))
  );
  const requested = new Set<string>();
  let opening: 'Comments' | 'Highlights' | 'Bookmarks' = 'Comments';
  await page.route('**/suhuf/annotations?**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    requested.add(
      `${params.get('source')}:${params.get('type') ?? 'annotations'}`
    );
    return route.fulfill({
      json: {
        // Include both sources to exercise the client guard as well as request scoping.
        items: annotations.filter(
          (item) =>
            params.get('type') !== 'bookmark' || item.type === 'bookmark'
        ),
        nextCursor: null,
      },
    });
  });
  await page.route('**/suhuf/citations?**', (route) => {
    const source = new URL(route.request().url()).searchParams.get('source');
    const isBookmark = opening === 'Bookmarks';
    const item = annotations.find(
      (entry) =>
        entry.source === source &&
        (isBookmark
          ? entry.type === 'bookmark'
          : entry.type !== 'bookmark' &&
            Boolean(entry.comment) === (opening === 'Comments'))
    );
    if (!item) return route.fallback();
    return route.fulfill({
      json: {
        citation: {
          address: {
            source: item.source,
            edition: item.edition,
            kind: item.kind,
            passage: item.passage,
          },
          label: item.label,
        },
        title: item.label,
        uuid: item.uuid,
        quotationText: item.selectedText,
        files: [],
      },
    });
  });

  await page.reload();
  const left = page.getByRole('region', { name: 'Left pane' });
  const right = page.getByRole('region', { name: 'Right pane' });
  const leftHighlight = left.getByRole('button', { name: 'Highlight text' });
  const rightComment = right.getByRole('button', { name: 'Add a comment' });
  await leftHighlight.click();
  await expect(leftHighlight).toHaveAttribute('aria-pressed', 'true');
  await expect(rightComment).toHaveAttribute('aria-pressed', 'false');
  await rightComment.click();
  await expect(rightComment).toHaveAttribute('aria-pressed', 'true');
  await expect(leftHighlight).toHaveAttribute('aria-pressed', 'true');
  await left.getByRole('tab', { name: 'Saheeh International' }).click();
  const divisions = right.getByRole('button', { name: 'List', exact: true });
  await expect(right).not.toHaveAttribute('data-active-pane');
  await divisions.click();
  await expect(divisions).toHaveAttribute('aria-pressed', 'true');
  await expect(right).toHaveAttribute('data-active-pane', '');
  for (const [index, { source, label, uuid }] of books.entries()) {
    const pane = index === 0 ? left : right;
    const other = index === 0 ? right : left;
    const sidebar = pane.getByRole('region', { name: 'Book sidebar' });
    for (const mode of ['Comments', 'Highlights', 'Bookmarks'] as const) {
      opening = mode;
      await other.getByRole('tab').click();
      await expect(pane).not.toHaveAttribute('data-active-pane');
      await pane.getByRole('button', { name: mode, exact: true }).click();
      await expect(sidebar.getByRole('listitem')).toHaveCount(1);
      await expect(pane).toHaveAttribute('data-active-pane', '');
      const item = sidebar.getByRole('button', {
        name: new RegExp(`^${label} .*1:${uuid}`),
      });
      await expect(item).toBeVisible();
      expect(
        requested.has(
          `${source}:${mode === 'Bookmarks' ? 'bookmark' : 'annotations'}`
        )
      ).toBe(true);
      await other.getByRole('tab').click();
      await expect(pane).not.toHaveAttribute('data-active-pane');
      await item.click();
      await expect(pane).toHaveAttribute('data-active-pane', '');
      await expect(pane.getByRole('tab', { name: label })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(
        pane.locator(`[data-reading-passage-uuid="${uuid}"]`).first()
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Expand bottom panel' })
      ).toBeVisible();
    }
  }
  await divisions.click();
  const surah = right.getByRole('button', { name: /1. Al-Fatihah/ });
  await expect(surah).toBeVisible();
  await left.getByRole('tab', { name: 'Saheeh International' }).click();
  await expect(right).not.toHaveAttribute('data-active-pane');
  await surah.click();
  await expect(right).toHaveAttribute('data-active-pane', '');
  await expect(
    right.locator('[data-reading-passage-uuid="1"]').first()
  ).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
  test(`shows saved annotations without deletion controls in Connections in ${theme}`, async ({
    page,
  }) => {
    await setup(page, theme, {
      layout: {
        isBottomTabOpen: true,
        bottomPanelSize: 50,
        bottomTab: 'book:sahih',
        connectionTabs: [
          { kind: 'book', source: 'sahih', name: 'Saheeh International' },
        ],
      },
      panels: [
        {
          activeTabId: 'book:sahih',
          tabs: [{ id: 'book:sahih', fileType: 'reading', source: 'sahih' }],
          direction: 'left',
          active: true,
          fileType: 'reading',
          source: 'sahih',
        },
      ],
      positions: {
        [positionKey(['connections', 'book', 'sahih'])]: {
          id: 'ayah-1',
          uuid: 1,
          offset: 0,
        },
      },
    });
    let deletes = 0;
    const annotation = {
      source: 'sahih',
      edition: 'fixture-edition',
      kind: 'ayah',
      passage: '1',
      uuid: 1,
      label: 'Saheeh International · 1:1',
      color: 'yellow',
      status: 'current',
    };
    await page.route('http://localhost:4005/suhuf/annotations**', (route) => {
      if (route.request().method() === 'DELETE') deletes++;
      return route.fulfill({
        json: {
          items: [
            {
              ...annotation,
              _id: 'a'.repeat(24),
              selectedText: 'Translation',
              textOffset: 0,
              offset: 0,
              comment: 'Example question',
            },
            {
              ...annotation,
              _id: 'b'.repeat(24),
              selectedText: 'fixture',
              textOffset: 12,
              offset: 12,
              comment: '',
            },
          ],
          nextCursor: null,
        },
      });
    });
    await page.reload();
    const main = page.getByRole('region', { name: 'Left pane', exact: true });
    const connection = page
      .getByTestId('suhuf-bottom-panel-header')
      .locator('..')
      .getByRole('tabpanel', { name: 'Saheeh International' });
    const comment = connection.getByRole('button', { name: /Open comment on/ });
    await expect(comment).toBeVisible();
    await expect(
      connection.getByRole('button', { name: /Delete (comment|highlight) on/ })
    ).toHaveCount(0);
    await expect(connection.locator('[data-annotation-controls]')).toHaveCount(
      1
    );
    await expect
      .poll(() =>
        connection.evaluate((element) =>
          [...CSS.highlights.entries()]
            .filter(
              ([name, ranges]) =>
                name.startsWith('suhuf-') &&
                [...ranges].some((range) =>
                  element.contains(range.startContainer)
                )
            )
            .map(([name]) => name.split('-').at(-1))
            .sort()
        )
      )
      .toEqual(['comment', 'highlight']);
    await expect(
      main.getByRole('button', { name: /Delete comment on/ })
    ).toHaveCount(1);
    await expect(
      main.getByRole('button', { name: /Delete highlight on/ })
    ).toHaveCount(1);
    await comment.click();
    await expect(
      page.getByRole('dialog', { name: 'Book comment' })
    ).toContainText('Example question');
    await expect(
      page
        .getByRole('dialog', { name: 'Book comment' })
        .getByRole('button', { name: 'Edit comment', exact: true })
    ).toHaveCount(0);
    expect(deletes).toBe(0);
  });

  test(`saves, reopens, and removes a bookmark with aligned reader controls in ${theme}`, async ({
    page,
  }, info) => {
    await setup(page, theme);
    let saved: Record<string, unknown> | undefined;
    let sourceBookmarkReads = 0;
    await page.route('http://localhost:4005/suhuf/annotations**', (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === 'POST') {
        expect(url.pathname).toBe('/suhuf/annotations/bookmarks');
        const { source, passage } = request.postDataJSON();
        saved = {
          _id: 'a'.repeat(24),
          source,
          passage: String(passage),
          uuid: passage,
          edition: 'fixture-edition',
          kind: 'ayah',
          label: `Arabic Quran · 1:${passage}`,
          selectedText: '',
          comment: '',
          offset: 0,
          status: 'current',
          type: 'bookmark',
        };
        return route.fulfill({ status: 201, json: saved });
      }
      if (request.method() === 'DELETE') {
        expect(url.pathname.endsWith('/' + saved?._id)).toBe(true);
        saved = undefined;
        return route.fulfill({ json: { deleted: true } });
      }
      if (
        url.searchParams.has('source') &&
        url.searchParams.get('type') === 'bookmark'
      )
        sourceBookmarkReads++;
      return route.fulfill({
        json: { items: saved ? [saved] : [], nextCursor: null },
      });
    });
    const pane = page.getByRole('region', { name: 'Left pane' });
    const bookmark = pane.getByRole('button', { name: 'Bookmark passage' });
    const remove = pane.getByRole('button', { name: 'Remove bookmark' });
    const sidebarButton = pane.getByRole('button', {
      name: 'Bookmarks',
      exact: true,
    });
    const sidebar = pane.getByRole('region', { name: 'Book sidebar' });
    for (const [highlight, button] of [
      [
        pane.getByRole('button', { name: 'Highlights', exact: true }),
        sidebarButton,
      ],
      [
        pane.getByRole('button', { name: 'Highlight text', exact: true }),
        bookmark,
      ],
    ]) {
      await expect(button).toBeEnabled();
      const highlightBounds = await highlight.boundingBox();
      const bookmarkBounds = await button.boundingBox();
      expect(bookmarkBounds!.y).toBeGreaterThan(highlightBounds!.y);
      expect(bookmarkBounds!.width).toBeCloseTo(highlightBounds!.width);
      expect(bookmarkBounds!.height).toBeCloseTo(highlightBounds!.height);
      await expect(button.locator('svg')).toHaveCSS(
        'width',
        info.project.name === 'mobile' ? '13px' : '15px'
      );
    }
    if (info.project.name === 'desktop') {
      await pane.getByRole('region', { name: 'Book text' }).focus();
      await page.keyboard.press('b');
    } else {
      await bookmark.tap();
    }
    await expect(remove).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByText('Bookmark added', { exact: true })
    ).toBeVisible();
    await expect(remove).toBeEnabled();
    await page.reload();
    await expect(remove).toBeEnabled();
    await sidebarButton.click();
    const entry = sidebar.getByRole('button', { name: /^Arabic Quran/ });
    const citation = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/suhuf/citations'
    );
    await entry.click();
    expect((await citation).ok()).toBe(true);
    await sidebar.getByRole('button', { name: /^Delete bookmark/ }).click();
    await expect(sidebar).toContainText('No bookmarks yet.');
    await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
    expect(saved).toBeUndefined();
    await sidebarButton.click();
    await bookmark.click();
    await remove.click();
    await expect(
      page.getByText('Bookmark removed', { exact: true }).last()
    ).toBeVisible();
    await expect(bookmark).toBeEnabled();
    const readsBeforeScroll = sourceBookmarkReads;
    const viewport = pane.getByRole('region', { name: 'Book text' });
    await viewport.evaluate((element) => {
      element.style.maxHeight = '20px';
    });
    await expect
      .poll(() =>
        viewport.evaluate(
          (element) => element.scrollHeight - element.clientHeight
        )
      )
      .toBeGreaterThan(0);
    await viewport.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
    await expect(
      pane.getByRole('button', { name: /^(Bookmark passage|Remove bookmark)$/ })
    ).toBeEnabled();
    expect(sourceBookmarkReads).toBe(readsBeforeScroll);
  });

  test(`saves a private book highlight and comment and reopens its passage in ${theme}`, async ({
    page,
  }, info) => {
    info.setTimeout(120_000);
    await setup(page, theme);
    const pane = page.getByRole('region', { name: 'Left pane' });
    const words = pane
      .locator('[data-reading-ayah="1"] [data-reading-text]')
      .first();
    await expect(words).toBeVisible({ timeout: 20_000 });
    for (const [label, shortcut] of [
      ['Select text', 'V'],
      ['Add a comment', 'S'],
      ['Highlight text', 'Shift+H'],
    ] as const) {
      const tool = pane.getByRole('button', { name: label });
      await expect(tool).toHaveText('');
      await expect(tool).toHaveAttribute('aria-keyshortcuts', shortcut);
    }
    if (info.project.name === 'desktop') {
      await pane.getByRole('button', { name: 'Select text' }).hover();
      await expect(page.getByRole('tooltip')).toContainText('Select text (V)');
    }
    const selectedText = (await words.textContent())!.trim();
    const annotations: Record<string, unknown>[] = [];
    await page.route('http://localhost:4005/suhuf/citations**', (route) => {
      const url = new URL(route.request().url());
      return route.fulfill({
        json: {
          citation: {
            address: {
              source: url.searchParams.get('source'),
              edition: 'fixture-edition',
              kind: 'ayah',
              passage: url.searchParams.get('uuid'),
            },
            label: 'Arabic Quran · 1:1',
          },
          uuid: 1,
          title: 'Arabic Quran',
          quotationText: selectedText,
          files: [],
        },
      });
    });
    const highlightSave = Promise.withResolvers<void>();
    const commentSave = Promise.withResolvers<void>();
    const commentDelete = Promise.withResolvers<void>();
    const commentEdit = Promise.withResolvers<void>();
    let failCommentEdit = true;
    let failCommentSave = true;
    await page.route(
      'http://localhost:4005/suhuf/annotations**',
      async (route) => {
        const method = route.request().method();
        if (method === 'POST') {
          const body = route.request().postDataJSON();
          await (body.comment ? commentSave.promise : highlightSave.promise);
          if (body.comment && failCommentSave) {
            failCommentSave = false;
            return route.fulfill({
              status: 400,
              json: { message: 'Selection unavailable' },
            });
          }
          const item = {
            _id: `${'a'.repeat(23)}${(annotations.length + 1).toString(16)}`,
            ...body,
            uuid: body.passage,
            edition: 'fixture-edition',
            kind: 'ayah',
            label: 'Arabic Quran · 1:1',
            offset: 0,
            status: 'current',
          };
          annotations.push(item);
          return route.fulfill({ status: 201, json: item });
        }
        if (method === 'PATCH') {
          const id = new URL(route.request().url()).pathname.split('/').at(-1);
          const item = annotations.find((annotation) => annotation._id === id)!;
          await commentEdit.promise;
          if (failCommentEdit) {
            failCommentEdit = false;
            return route.fulfill({
              status: 500,
              json: { message: 'Save failed' },
            });
          }
          Object.assign(item, route.request().postDataJSON());
          return route.fulfill({ json: item });
        }
        if (method === 'DELETE') {
          const id = new URL(route.request().url()).pathname.split('/').at(-1);
          const index = annotations.findIndex((item) => item._id === id);
          if (index >= 0 && annotations[index].comment)
            await commentDelete.promise;
          if (index >= 0) annotations.splice(index, 1);
          return route.fulfill({ json: { deleted: true } });
        }
        return route.fulfill({
          json: { items: annotations, nextCursor: null },
        });
      }
    );
    await expect(
      pane.getByRole('button', { name: 'Select text' })
    ).toHaveAttribute('aria-pressed', 'true');
    const selectionBackground = () =>
      words.evaluate(
        (element) => getComputedStyle(element, '::selection').backgroundColor
      );
    const arrowSelection = await selectionBackground();
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    const connections = page.getByRole('dialog', {
      name: 'Passage connections',
    });
    await expect(connections).toBeVisible();
    await connections.getByRole('button', { name: 'Cancel' }).click();
    await pane.getByRole('button', { name: 'Highlight text' }).click();
    const bookText = pane.getByRole('region', { name: 'Book text' });
    await bookText.focus();
    await page.keyboard.press('Shift+h');
    await expect(bookText).toHaveCSS('outline-style', 'none');
    expect(
      await words.evaluate((element) => getComputedStyle(element).cursor)
    ).toContain('%23f1c95a');
    expect(await selectionBackground()).toBe(arrowSelection);
    await words.evaluate(async (element) => {
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const text = walker.nextNode()!;
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, 1);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
      await new Promise((resolve) => setTimeout(resolve, 250));
    });
    expect(annotations).toHaveLength(0);
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
      document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    });
    await expect(
      pane.getByRole('button', { name: /Delete highlight on/ })
    ).toBeDisabled();
    expect(annotations).toHaveLength(0);
    highlightSave.resolve();
    await expect.poll(() => annotations.length).toBe(1);
    await expect(connections).not.toBeVisible();
    await expect(
      page.getByRole('dialog', { name: 'Comment on passage' })
    ).not.toBeVisible();
    await page.keyboard.press('s');
    await expect(
      pane.getByRole('button', { name: 'Add a comment' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      await words.evaluate((element) => getComputedStyle(element).cursor)
    ).toContain('%23ea802a');
    expect(await selectionBackground()).toBe(arrowSelection);
    const selectCommentText = () =>
      words.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const selection = window.getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
      });
    const commentMarks = () =>
      words.evaluate(
        (element) =>
          [...CSS.highlights.entries()]
            .filter(
              ([name]) => name.startsWith('suhuf-') && name.endsWith('-comment')
            )
            .flatMap(([, ranges]) => [...ranges])
            .filter((range) => element.contains(range.startContainer)).length
      );
    await selectCommentText();
    const firstComment = page.getByRole('dialog', {
      name: 'Comment on passage',
    });
    await expect(firstComment).toBeVisible();
    await expect(connections).not.toBeVisible();
    await expect.poll(commentMarks).toBe(1);
    await expect(
      pane.getByRole('button', { name: /Delete comment on/ })
    ).toHaveCount(0);
    expect(annotations).toHaveLength(1);
    await firstComment.getByRole('button', { name: 'Cancel' }).click();
    await expect(firstComment).not.toBeVisible();
    await expect.poll(commentMarks).toBe(0);
    await selectCommentText();
    await expect(firstComment).toBeVisible();
    await firstComment
      .getByRole('textbox', { name: 'Private comment' })
      .fill('\u200b');
    await expect(
      firstComment.getByRole('button', { name: 'Save comment' })
    ).toBeDisabled();
    await expect(firstComment.getByRole('alert')).toHaveText(
      'Comment must contain visible text.'
    );
    await firstComment
      .getByRole('textbox', { name: 'Private comment' })
      .fill('x'.repeat(4_001));
    await expect(firstComment.getByRole('alert')).toHaveText(
      'Comment must be 4000 characters or fewer.'
    );
    await expect(
      firstComment.getByRole('button', { name: 'Save comment' })
    ).toBeDisabled();
    await firstComment
      .getByRole('textbox', { name: 'Private comment' })
      .fill('Ask my teacher about this wording.');
    await expect.poll(commentMarks).toBe(1);
    await firstComment.getByRole('button', { name: 'Save comment' }).click();
    await expect(firstComment).not.toBeVisible();
    await expect(
      pane.getByRole('button', { name: /Delete comment on/ })
    ).toBeDisabled();
    expect(annotations).toHaveLength(1);
    await expect.poll(commentMarks).toBe(1);
    commentSave.resolve();
    await expect(firstComment.getByRole('alert')).toHaveText(
      'Could not save this comment. Try again.'
    );
    await expect(
      firstComment.getByRole('textbox', { name: 'Private comment' })
    ).toHaveValue('Ask my teacher about this wording.');
    await expect(
      pane.getByRole('button', { name: /Delete comment on/ })
    ).toHaveCount(0);
    await expect.poll(commentMarks).toBe(1);
    await firstComment.getByRole('button', { name: 'Save comment' }).click();
    await pane.getByRole('button', { name: 'Highlights' }).click();
    await expect(
      pane.getByRole('button', { name: /Delete annotation:/ })
    ).toHaveCount(1);
    await expect(
      pane.getByText('Ask my teacher about this wording.')
    ).toHaveCount(0);
    await pane.getByRole('button', { name: 'Comments' }).click();
    const annotationSidebar = pane.getByRole('region', {
      name: 'Book sidebar',
    });
    const commentText = annotationSidebar.getByText(
      'Ask my teacher about this wording.'
    );
    await expect(commentText).toBeVisible();
    const commentSearch = annotationSidebar.getByRole('textbox', {
      name: 'Search comments',
    });
    await commentSearch.fill('TEACHER');
    await expect(annotationSidebar.locator('mark')).toHaveText('teacher');
    await commentSearch.fill('1:1');
    await expect(annotationSidebar.locator('mark')).toHaveText('1:1');
    await commentSearch.fill('no matching annotation');
    await expect(
      annotationSidebar.getByText('No matching comments')
    ).toBeVisible();
    await commentSearch.clear();
    await expect(
      annotationSidebar.getByText('1:1', { exact: true })
    ).toBeVisible();
    await expect(annotationSidebar.getByText(/Arabic Quran/)).toHaveCount(0);
    expect((await annotationSidebar.boundingBox())!.width).toBeCloseTo(
      info.project.name === 'mobile' ? 160 : 240
    );
    const sidebarDelete = annotationSidebar.getByRole('button', {
      name: /Delete annotation:/,
    });
    await expect(sidebarDelete).toHaveText('');
    await expect(sidebarDelete.locator('svg')).toBeVisible();
    const row = annotationSidebar.getByRole('listitem').first();
    await expect
      .poll(async () => {
        const rowBounds = (await row.boundingBox())!;
        const commentBounds = (await commentText.boundingBox())!;
        return (
          rowBounds.y +
          rowBounds.height -
          commentBounds.y -
          commentBounds.height
        );
      })
      .toBeLessThanOrEqual(12);
    const rowBox = (await row.boundingBox())!;
    const deleteButtonBox = (await sidebarDelete.boundingBox())!;
    expect(deleteButtonBox.y - rowBox.y).toBeLessThan(12);
    expect(
      rowBox.x + rowBox.width - deleteButtonBox.x - deleteButtonBox.width
    ).toBeLessThan(5);
    const selectedWordsColor = await annotationSidebar
      .getByText(selectedText, { exact: true })
      .evaluate((element) => getComputedStyle(element).color);
    await expect(commentText).not.toHaveCSS('color', selectedWordsColor);
    if (info.project.name === 'desktop') {
      await sidebarDelete.hover();
      await expect(sidebarDelete).toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0)'
      );
      await expect(sidebarDelete.locator('xpath=..')).toHaveCSS(
        'background-color',
        theme === 'dark' ? 'rgb(41, 41, 41)' : 'rgb(222, 222, 222)'
      );
      await page.mouse.move(0, 0);
    }
    await info.attach('book-highlight-and-comment', {
      body: await pane.screenshot({
        path: info.outputPath('annotation-sidebar.png'),
      }),
      contentType: 'image/png',
    });
    // Updating the division list must not rebuild the marks in the book text.
    await pane.getByRole('button', { name: 'List', exact: true }).click();
    const surahSearch = annotationSidebar.getByPlaceholder('Search surahs');
    await expect(annotationSidebar.getByText('1. Al-Fatihah')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...CSS.highlights.entries()]
            .filter(
              ([name, ranges]) => name.startsWith('suhuf-') && ranges.size > 0
            )
            .map(([name]) => name.split('-').at(-1))
            .sort()
        )
      )
      .toEqual(['comment', 'highlight']);
    const markSnapshot = await page.evaluateHandle(() =>
      [...CSS.highlights.entries()].filter(([name]) =>
        name.startsWith('suhuf-')
      )
    );
    expect(
      await markSnapshot.evaluate((marks) => marks.length)
    ).toBeGreaterThan(0);
    await surahSearch.fill('no matching surah');
    await expect(
      annotationSidebar.getByText('No matching Surah')
    ).toBeVisible();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
    );
    expect(
      await markSnapshot.evaluate((marks) =>
        marks.every(([name, mark]) => CSS.highlights.get(name) === mark)
      )
    ).toBe(true);
    await markSnapshot.dispose();
    await pane.getByRole('button', { name: 'Comments' }).click();
    await pane.getByRole('button', { name: 'Comments' }).click();
    await expect(
      pane.getByRole('button', { name: /Open comment on/ }).first()
    ).toBeVisible({ timeout: 5000 });
    const marker = pane
      .getByRole('button', { name: /Open comment on/ })
      .first();
    await expect(marker.locator('xpath=..')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0.55)'
    );
    // Keep enough text outside the viewport to exercise scrolling on wide screens.
    const previousHeight = await bookText.evaluate((element) => {
      const value = element.style.maxHeight;
      element.style.maxHeight = '160px';
      return value;
    });
    const markerBox = (await marker.boundingBox())!;
    const textBox = (await words.boundingBox())!;
    expect(markerBox.y + markerBox.height).toBeLessThanOrEqual(textBox.y + 6);
    expect(
      await marker.evaluate((element) =>
        Boolean(element.closest('[data-reading-line]'))
      )
    ).toBe(true);
    const initialScroll = await bookText.evaluate(
      (element) => element.scrollTop
    );
    const scrollDelta = await bookText.evaluate((element) => {
      const start = element.scrollTop;
      const remaining = element.scrollHeight - element.clientHeight - start;
      const top = start + (remaining >= 20 ? 20 : -20);
      element.scrollTo({ top, behavior: 'instant' });
      return element.scrollTop - start;
    });
    expect(Math.abs(scrollDelta)).toBeGreaterThan(10);
    await expect
      .poll(async () =>
        Math.abs((await words.boundingBox())!.y - textBox.y + scrollDelta)
      )
      .toBeLessThan(1);
    await expect
      .poll(async () => {
        const currentMarker = (await marker.boundingBox())!;
        const currentText = (await words.boundingBox())!;
        return Math.abs(
          currentMarker.y - currentText.y - (markerBox.y - textBox.y)
        );
      })
      .toBeLessThan(1);
    await bookText.evaluate((element, top) => {
      element.scrollTo({ top, behavior: 'instant' });
    }, initialScroll);
    await expect
      .poll(async () => Math.abs((await words.boundingBox())!.y - textBox.y))
      .toBeLessThan(1);
    await bookText.evaluate((element, height) => {
      element.style.maxHeight = height;
    }, previousHeight);
    const deleteComment = pane.getByRole('button', {
      name: /Delete comment on/,
    });
    const deleteHighlight = pane.getByRole('button', {
      name: /Delete highlight on/,
    });
    await expect(deleteComment).toBeVisible();
    await expect(deleteHighlight).toBeVisible();
    const deleteBox = (await deleteComment.boundingBox())!;
    const visibleMarker = (await marker.boundingBox())!;
    expect(
      deleteBox.x - visibleMarker.x - visibleMarker.width
    ).toBeGreaterThanOrEqual(4);
    const toolbarIcon = pane
      .getByRole('button', { name: 'Add a comment' })
      .locator('svg');
    const iconWidth = await toolbarIcon.evaluate(
      (element) => getComputedStyle(element).width
    );
    await expect(marker.locator('svg')).toHaveCSS('width', iconWidth);
    await expect(deleteComment.locator('svg')).toHaveCSS('width', iconWidth);
    await info.attach('annotation-controls', {
      body: await pane.screenshot({
        path: info.outputPath('annotation-controls.png'),
      }),
      contentType: 'image/png',
    });
    await pane
      .getByRole('button', { name: /Open comment on/ })
      .first()
      .click();
    await expect(
      page.getByRole('dialog', { name: 'Book comment' })
    ).toContainText('Ask my teacher about this wording.');
    await page
      .getByRole('dialog', { name: 'Book comment' })
      .getByRole('button', { name: 'Edit comment' })
      .click();
    const markerEdit = page.getByRole('dialog', { name: 'Edit comment' });
    await markerEdit
      .getByRole('textbox', { name: 'Private comment' })
      .fill('Discard this draft');
    await markerEdit.getByRole('button', { name: 'Cancel' }).click();
    await expect(markerEdit).not.toBeVisible();
    expect(annotations).toHaveLength(2);
    expect(annotations[0]).toMatchObject({
      selectedText,
      color: 'yellow',
      comment: '',
    });
    expect(annotations[1]).toMatchObject({
      selectedText,
      comment: 'Ask my teacher about this wording.',
    });
    await page.keyboard.press('s');
    await expect(
      pane.getByRole('button', { name: 'Add a comment' })
    ).toHaveAttribute('aria-pressed', 'true');
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    const commentDialog = page.getByRole('dialog', {
      name: 'Comment on passage',
    });
    await expect(commentDialog).toBeVisible();
    await expect(connections).not.toBeVisible();
    await commentDialog
      .getByRole('textbox', { name: 'Private comment' })
      .focus();
    await page.keyboard.press('v');
    await expect(
      commentDialog.getByRole('textbox', { name: 'Private comment' })
    ).toHaveValue('v');
    await commentDialog
      .getByRole('textbox', { name: 'Private comment' })
      .fill('');
    await expect(
      commentDialog.getByRole('button', { name: 'Save comment' })
    ).toBeDisabled();
    await expect(commentDialog.getByText('0 / 4000')).toBeVisible();
    await commentDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(
      pane.getByRole('button', { name: 'Add a comment' })
    ).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Shift+h');
    await expect(
      pane.getByRole('button', { name: 'Highlight text' })
    ).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('v');
    await expect(
      pane.getByRole('button', { name: 'Select text' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(await selectionBackground()).toBe(arrowSelection);
    await page.reload();
    const commentsButton = pane.getByRole('button', { name: 'Comments' });
    if ((await commentsButton.getAttribute('aria-pressed')) !== 'true')
      await commentsButton.click();
    await expect(
      pane.getByText('Ask my teacher about this wording.')
    ).toBeVisible();
    const pencil = pane.getByRole('button', { name: /Edit comment:/ });
    const cross = pane.getByRole('button', { name: /Delete annotation:/ });
    await expect(pencil.locator('svg')).toHaveCSS(
      'width',
      await cross
        .locator('svg')
        .evaluate((icon) => getComputedStyle(icon).width)
    );
    if (info.project.name === 'desktop') {
      await pencil.hover();
      await expect(pencil).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
    await pencil.click();
    const editDialog = page.getByRole('dialog', { name: 'Edit comment' });
    const draftComment = editDialog.getByRole('textbox', {
      name: 'Private comment',
    });
    await expect(draftComment).toHaveValue(
      'Ask my teacher about this wording.'
    );
    await draftComment.fill('   ');
    await expect(
      editDialog.getByRole('button', { name: 'Save comment' })
    ).toBeDisabled();
    await draftComment.fill('A revised question for my teacher.');
    await editDialog.getByRole('button', { name: 'Save comment' }).click();
    const editSidebar = page.locator('[data-suhuf-pane="left"]');
    await expect(
      editSidebar.getByText('A revised question for my teacher.')
    ).toBeVisible();
    expect(annotations[1].comment).toBe('Ask my teacher about this wording.');
    commentEdit.resolve();
    await expect(
      editSidebar.getByText('Ask my teacher about this wording.')
    ).toBeVisible();
    await expect(draftComment).toHaveValue(
      'A revised question for my teacher.'
    );
    await editDialog.getByRole('button', { name: 'Save comment' }).click();
    await expect(editDialog).not.toBeVisible();
    await expect
      .poll(() => annotations[1].comment)
      .toBe('A revised question for my teacher.');
    await pane
      .getByRole('region', { name: 'Book sidebar' })
      .getByRole('button', { name: /Arabic Quran/ })
      .first()
      .click();
    await expect(
      pane.locator('[data-reading-passage-uuid="1"]').first()
    ).toBeVisible();
    await commentsButton.click();
    if (info.project.name === 'mobile') await deleteComment.tap();
    else await deleteComment.click();
    await expect(deleteComment).toHaveCount(0);
    expect(annotations).toHaveLength(2);
    commentDelete.resolve();
    await expect.poll(() => annotations.length).toBe(1);
    await expect(
      pane.getByRole('button', { name: /Open comment on/ })
    ).toHaveCount(0);
    if (info.project.name === 'mobile') await deleteHighlight.tap();
    else await deleteHighlight.click();
    await expect.poll(() => annotations.length).toBe(0);
    await pane.getByRole('button', { name: 'Highlights' }).click();
    await expect(pane.getByText('No highlights yet.')).toBeVisible();
    await pane.getByRole('button', { name: 'Highlights' }).click();
    await expect(
      pane.getByRole('button', { name: /Open comment on/ })
    ).toHaveCount(0);
  });
}

test('centers the transparent annotation error and retries in the book sidebar', async ({
  page,
}) => {
  await setup(page, 'dark');
  const pane = page.getByRole('region', { name: 'Left pane' });
  await expect(pane.getByRole('region', { name: 'Book text' })).toBeVisible();
  let unavailable = true;
  await page.route('http://localhost:4005/suhuf/annotations**', (route) =>
    new URL(route.request().url()).searchParams.has('type') || !unavailable
      ? route.fulfill({ json: { items: [], nextCursor: null } })
      : route.fulfill({
          status: 503,
          json: { message: 'Annotations unavailable' },
        })
  );
  await pane.getByRole('button', { name: 'Comments' }).click();
  const sidebar = pane.getByRole('region', { name: 'Book sidebar' });
  const error = sidebar.getByRole('alert');
  const card = error.locator(':scope > div');
  const retry = sidebar.getByRole('button', {
    name: 'Retry loading annotations',
  });
  await expect(retry).toBeVisible({ timeout: 15_000 });
  await expect(card).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const outer = (await error.boundingBox())!;
  const inner = (await card.boundingBox())!;
  expect(
    Math.abs(outer.x + outer.width / 2 - inner.x - inner.width / 2)
  ).toBeLessThan(2);
  expect(
    Math.abs(outer.y + outer.height / 2 - inner.y - inner.height / 2)
  ).toBeLessThan(2);
  unavailable = false;
  await retry.click();
  await expect(sidebar.getByText('No comments yet.')).toBeVisible();
});

test('Suhuf window controls stay separate at narrow mobile width', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await setup(page, 'dark');
  const header = page.locator('[data-window-header]');
  const names = [
    'Quran reading settings',
    'Maximize reading area',
    'Toggle split',
    'Toggle sidebar',
    'Toggle bottom panel',
    'Toggle history sidebar',
  ];
  const controls = await Promise.all(
    names.map(async (name) => {
      const button = header.getByRole('button', { name });
      await expect(button).toBeVisible();
      const icon = button.locator('svg');
      const buttonBox = (await button.boundingBox())!;
      const iconBox = (await icon.boundingBox())!;
      expect(iconBox.width).toBeLessThanOrEqual(buttonBox.width);
      return buttonBox;
    })
  );
  for (let index = 1; index < controls.length; index++)
    expect(controls[index].x).toBeGreaterThanOrEqual(
      controls[index - 1].x + controls[index - 1].width
    );
  const headerBox = (await header.boundingBox())!;
  expect(controls.at(-1)!.x + controls.at(-1)!.width).toBeLessThanOrEqual(
    headerBox.x + headerBox.width
  );
  await info.attach('suhuf-narrow-window-header', {
    body: await header.screenshot({
      path: info.outputPath('suhuf-narrow-window-header.png'),
    }),
    contentType: 'image/png',
  });
});

test('history uses the Suhuf palette in light mode', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-21T09:25:00.000Z'));
  await setup(page, 'light', {
    layout: { isBottomTabOpen: false },
    panels: [
      {
        activeTabId: 'book:indopak',
        tabs: [{ id: 'book:indopak', fileType: 'reading', source: 'indopak' }],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'indopak',
      },
    ],
    connectionHistory: {
      cursor: 1,
      entries: [
        {
          source: { kind: 'book', source: 'indopak', name: 'Arabic Quran' },
          position: { id: 'ayah-1', uuid: 1, offset: 0 },
          visitedAt: '2026-12-21T09:15:00.000Z',
        },
        {
          source: {
            kind: 'book',
            source: 'sahih',
            name: 'Saheeh International',
          },
          position: { id: 'ayah-2', uuid: 2, offset: 0 },
          visitedAt: '2026-12-21T09:22:00.000Z',
        },
      ],
    },
  });
  await page.getByRole('button', { name: 'Toggle history sidebar' }).click();
  const history = page.getByRole('complementary', {
    name: 'Connections history',
  });
  await expect(
    history.getByRole('button', { name: /Saheeh International/ })
  ).toHaveAttribute('aria-current', 'step');
  await expect(history.getByText('3m')).toBeVisible();
  const latest = (await history
    .getByRole('button', { name: /Saheeh International/ })
    .boundingBox())!;
  const earlier = (await history
    .getByRole('button', { name: /Arabic Quran/ })
    .boundingBox())!;
  expect(latest.y).toBeLessThan(earlier.y);
  await expect(history).toHaveScreenshot('connections-history-light.png');
});

test('reloading an open Document restores its saved cursor and scroll', async ({
  page,
}) => {
  const fileId = 'b'.repeat(24);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await setup(
    page,
    'dark',
    {
      layout: { isBottomTabOpen: false },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'user',
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs: [
            {
              id: `file:${fileId}`,
              fileType: 'user',
              source: fileId,
              name: 'Reading notes',
            },
          ],
        },
      ],
      positions: {
        [positionKey(['file', fileId])]: {
          id: 'document',
          word: 4,
          offset: 64,
        },
      },
    },
    true,
    {
      schemaVersion: 1,
      revision: 1,
      content: {
        type: 'doc',
        content: Array.from({ length: 50 }, (_, index) => ({
          type: 'paragraph',
          attrs: {
            id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          },
          content: [{ type: 'text', text: `Study paragraph ${index + 1}` }],
        })),
      },
    }
  );
  const editor = page.getByRole('textbox', { name: 'Document text' });
  await expect(editor).toBeVisible({ timeout: 15_000 });
  const contentLoad = Promise.withResolvers<void>();
  await page.route(
    `**/resources/${fileId}/content`,
    async (route) => {
      await contentLoad.promise;
      await route.fallback();
    },
    { times: 1 }
  );
  try {
    await page.reload();
    const panel = page.getByRole('tabpanel', {
      name: 'Reading notes',
      exact: true,
    });
    const loader = panel.getByRole('status', { name: 'Loading Document' });
    await expect(loader).toBeVisible();
    const contentArea = (await panel.boundingBox())!;
    const loadingArea = (await loader.boundingBox())!;
    const ring = (await loader.locator('[data-loading-ring]').boundingBox())!;
    expect(loadingArea.width).toBeCloseTo(contentArea.width, 0);
    expect(loadingArea.height).toBeCloseTo(contentArea.height, 0);
    expect(ring.x + ring.width / 2).toBeCloseTo(
      contentArea.x + contentArea.width / 2,
      0
    );
    expect(ring.y + ring.height / 2).toBeCloseTo(
      contentArea.y + contentArea.height / 2,
      0
    );
  } finally {
    contentLoad.resolve();
  }
  await expect(editor).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel('Line 1, column 4')).toBeVisible();
  const viewport = page.locator('[data-document-canvas]').locator('..');
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollTop))
    .toBe(64);
  expect(pageErrors).toEqual([]);
});

test('repairs a changed quotation edition through the book destination picker', async ({
  page,
  hasTouch,
}) => {
  const fileId = 'b'.repeat(24);
  const original = {
    address: {
      source: 'indopak',
      edition: 'retired-edition',
      kind: 'ayah',
      passage: '1',
    },
    label: 'Original edition · 1:1',
  };
  const state = await setup(
    page,
    hasTouch ? 'light' : 'dark',
    {
      layout: { isSplit: true, isBottomTabOpen: false },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'user',
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs: [
            {
              id: `file:${fileId}`,
              fileType: 'user',
              source: fileId,
              name: 'Reading notes',
            },
          ],
        },
        {
          activeTabId: 'book:indopak',
          tabs: [
            { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
          ],
          direction: 'right',
          active: false,
          fileType: 'reading',
          source: 'indopak',
        },
      ],
    },
    true,
    {
      schemaVersion: 1,
      revision: 0,
      content: {
        type: 'doc',
        content: [
          {
            type: 'quotation',
            attrs: { ...original, original: 'Original wording' },
            content: [
              {
                type: 'paragraph',
                attrs: { id: '3e497128-bfb2-46fb-9152-12efcb564ab1' },
                content: [{ type: 'text', text: 'My edited wording' }],
              },
            ],
          },
        ],
      },
    }
  );
  await page.route('http://localhost:4005/suhuf/citations**', (route) => {
    const uuid = Number(
      new URL(route.request().url()).searchParams.get('uuid')
    );
    return route.fulfill({
      json: {
        citation: {
          address: {
            source: 'indopak',
            edition: 'current-edition',
            kind: 'ayah',
            passage: String(uuid),
          },
          label: `Arabic Quran · 1:${uuid}`,
        },
        uuid,
        title: 'Arabic Quran',
        quotationText: 'Current source wording',
        files: [],
      },
    });
  });
  const editor = page.getByRole('textbox', { name: 'Document text' });
  await editor
    .getByRole('button', { name: 'Open source: Original edition · 1:1' })
    .click();
  const repair = page.getByRole('dialog', { name: 'Repair reference' });
  await expect(repair).toContainText('The cited source edition has changed.');
  await repair.getByRole('button', { name: 'Choose book' }).click();
  const picker = page.getByRole('region', { name: 'Right pane' });
  await expect(editor).toHaveAttribute('contenteditable', 'false');
  await picker.getByRole('button', { name: 'Use this passage' }).click();
  await picker.getByRole('button', { name: 'Add link', exact: true }).click();
  await expect
    .poll(() => state.savedDocument().content.content?.[0].attrs?.replacement)
    .toMatchObject({
      address: {
        source: 'indopak',
        edition: 'current-edition',
        kind: 'ayah',
        passage: '1',
      },
    });
  expect(state.savedDocument().content.content?.[0]).toMatchObject({
    attrs: { ...original, original: 'Original wording' },
    content: [{ content: [{ text: 'My edited wording' }] }],
  });
  await page.reload();
  await editor
    .getByRole('button', {
      name: 'Open replacement source: Arabic Quran · 1:1',
    })
    .click();
  await expect(
    page
      .getByTestId('suhuf-bottom-panel-header')
      .getByRole('tab', { name: 'Arabic Quran' })
  ).toHaveAttribute('aria-selected', 'true');
});

test('selected Document text links to a book passage and can be cancelled', async ({
  page,
  hasTouch,
}, info) => {
  test.setTimeout(120_000);
  const fileId = 'b'.repeat(24);
  const mode = hasTouch ? 'light' : 'dark';
  const state = await setup(
    page,
    mode,
    {
      layout: { isSplit: true, isBottomTabOpen: false },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'user',
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs: [
            {
              id: `file:${fileId}`,
              fileType: 'user',
              source: fileId,
              name: 'Reading notes',
            },
          ],
        },
        {
          activeTabId: 'book:indopak',
          tabs: [
            { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
          ],
          direction: 'right',
          active: false,
          fileType: 'reading',
          source: 'indopak',
        },
      ],
    },
    true
  );
  const editor = page.getByRole('textbox', { name: 'Document text' });
  const pane = page.getByRole('region', { name: 'Right pane' });
  async function startLink() {
    await expect(editor).toBeVisible({ timeout: 15_000 });
    await editor.press('Control+A');
    const link = page.getByRole('button', { name: 'Link', exact: true });
    if (!(await link.isVisible()))
      await page.getByRole('button', { name: 'More document tools' }).click();
    await link.click();
    const tabs = page.getByRole('tablist', { name: 'Link type' });
    await expect(tabs.getByRole('tab')).toHaveText([
      'Ayah',
      'Source',
      'Web address',
    ]);
    await expect(tabs.getByRole('tab', { name: 'Web address' })).toHaveCSS(
      'color',
      mode === 'light' ? 'rgb(97, 97, 97)' : 'rgb(134, 134, 134)'
    );
    await tabs.getByRole('tab', { name: 'Source', exact: true }).click();
    await expect(
      page.getByRole('tab', { name: 'Source', exact: true })
    ).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Book', exact: true }).click();
    await expect(pane.getByText('Choose link destination')).toBeVisible();
  }
  await startLink();
  const bookResize = page.getByRole('separator', {
    name: 'Resize workspace split',
    exact: true,
  });
  const bookSize = Number(await bookResize.getAttribute('aria-valuenow'));
  const savedBookRatio = JSON.stringify(
    state.config.layout?.[hasTouch ? 'mobileSplitRatio' : 'splitRatio']
  );
  await bookResize.press(hasTouch ? 'ArrowUp' : 'ArrowLeft');
  await expect(bookResize).toHaveAttribute(
    'aria-valuenow',
    String(bookSize - 5)
  );
  expect(
    JSON.stringify(
      state.config.layout?.[hasTouch ? 'mobileSplitRatio' : 'splitRatio']
    )
  ).toBe(savedBookRatio);
  await expect(editor).toHaveAttribute('contenteditable', 'false');
  await page.getByRole('button', { name: 'Toggle split', exact: true }).click();
  const interruption = page.getByRole('dialog', {
    name: 'Cancel passage selection?',
  });
  await expect(interruption).toBeVisible();
  await interruption.getByRole('button', { name: 'Keep selecting' }).click();
  await expect(editor).toHaveAttribute('contenteditable', 'false');
  expect(state.config.layout?.isSplit).toBe(true);
  await page.evaluate(() =>
    history.pushState(
      { ...history.state, idx: (history.state?.idx ?? 0) + 1 },
      '',
      `${location.pathname}?selection-check=1`
    )
  );
  await page.evaluate(() => history.back());
  await expect(interruption).toBeVisible();
  await interruption.getByRole('button', { name: 'Keep selecting' }).click();
  await expect(page).toHaveURL(/selection-check=1/);
  await expect(editor).toHaveAttribute('contenteditable', 'false');
  const controls = pane.getByRole('region', {
    name: 'Choose link destination',
  });
  const book = pane.getByRole('region', { name: 'Book text' });
  const passageButton = pane.getByRole('button', { name: 'Use this passage' });
  const dropdown = controls.getByRole('combobox', { name: 'Source book' });
  const frameColor =
    mode === 'light' ? 'rgb(229, 229, 229)' : 'rgb(24, 24, 24)';
  const contentColor =
    mode === 'light' ? 'rgb(255, 255, 255)' : 'rgb(31, 31, 31)';
  async function expectSurfaces(sectionColor: string, bookColor: string) {
    await expect(controls).toHaveCSS('background-color', sectionColor);
    await expect(dropdown).toHaveCSS('background-color', bookColor);
    await expect(passageButton).toBeVisible();
    await expect(
      pane.getByRole('button', { name: /Jump from Surah/ })
    ).toBeVisible();
    for (const [element, color] of [
      [book, bookColor],
      [passageButton, sectionColor],
    ] as const) {
      await expect
        .poll(() =>
          element.evaluate((node) => {
            for (
              let current: Element | null = node;
              current;
              current = current.parentElement
            ) {
              const background = getComputedStyle(current).backgroundColor;
              if (
                background !== 'rgba(0, 0, 0, 0)' &&
                background !== 'transparent'
              )
                return background;
            }
          })
        )
        .toBe(color);
    }
  }
  await expectSurfaces(frameColor, contentColor);
  await dropdown.click();
  const choices = page.getByRole('listbox');
  await expect(choices).toHaveCSS('background-color', frameColor);
  await choices.getByRole('option', { name: 'Saheeh International' }).click();
  await expectSurfaces(frameColor, contentColor);
  await info.attach(`link-destination-${mode}`, {
    body: await pane.screenshot({
      path: info.outputPath('link-destination.png'),
    }),
    contentType: 'image/png',
  });
  await dropdown.click();
  await choices.getByRole('option', { name: 'Arabic Quran' }).click();
  await expectSurfaces(frameColor, contentColor);
  await page.getByRole('button', { name: 'Toggle split', exact: true }).click();
  await interruption
    .getByRole('button', { name: 'Cancel selection', exact: true })
    .click();
  await expect.poll(() => state.config.layout?.isSplit).toBe(false);
  await expect(editor).toHaveAttribute('contenteditable', 'true');
  await expect
    .poll(() => page.evaluate(() => window.getSelection()?.toString()))
    .toBe('My reflection');
  expect(documentCitations(state.savedDocument().content)).toHaveLength(0);
  await page.getByRole('button', { name: 'Toggle split', exact: true }).click();
  await expect.poll(() => state.config.layout?.isSplit).toBe(true);
  await startLink();
  await pane.getByRole('combobox', { name: 'Source book' }).click();
  await page.getByRole('option', { name: 'Arabic Quran' }).click();
  const words = pane
    .locator('[data-reading-ayah="1"] [data-reading-text]')
    .first();
  await expect(words).toBeVisible();
  if (hasTouch) {
    await pane.getByRole('button', { name: 'Use this passage' }).tap();
  } else {
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
  }
  await pane.getByRole('button', { name: 'Add link' }).click();
  await expect(pane.getByText('Choose link destination')).toBeHidden();
  const sourceLink = editor.getByRole('link', { name: 'My reflection' });
  await expect(sourceLink).toBeVisible();
  await expect
    .poll(() => documentCitations(state.savedDocument().content).length)
    .toBe(1);
  await page.mouse.move(0, 0);
  await sourceLink.click();
  await expect.poll(() => state.config.layout?.bottomTab).toBe('book:indopak');
  const citedReader = page
    .getByRole('tabpanel', {
      name: 'Arabic Quran',
      exact: true,
    })
    .last();
  await expect(
    citedReader.locator('[data-connection-reading-content]')
  ).toHaveCSS('padding-right', '0px');
  const readingTools = page.getByRole('navigation', {
    name: 'Connection reading tools',
  });
  if (hasTouch) {
    await expect(readingTools).toHaveCount(0);
    const toggle = page.getByRole('button', {
      name: 'Connection reading controls',
    });
    await toggle.click();
    await expect(readingTools).toBeVisible();
    const toggleBox = (await toggle.boundingBox())!;
    const toolsBox = (await readingTools.boundingBox())!;
    expect(toolsBox.x + toolsBox.width / 2).toBeCloseTo(
      toggleBox.x + toggleBox.width / 2,
      0
    );
    expect(toolsBox.y + toolsBox.height).toBeCloseTo(toggleBox.y, 0);
  } else {
    await expect(
      citedReader.getByRole('navigation', {
        name: 'Connection reading tools',
      })
    ).toBeVisible();
  }
  await citedReader.screenshot({
    path: info.outputPath('connection-reading-toolbar-space.png'),
  });
  await expect(
    readingTools.getByRole('button', { name: 'View sources' })
  ).toHaveCount(0);
  if (hasTouch) {
    const header = page.getByTestId('suhuf-bottom-panel-header');
    await header.getByRole('button', { name: 'Maximize bottom panel' }).click();
    await expect(readingTools).toBeVisible();
    const toggle = page.getByRole('button', {
      name: 'Connection reading controls',
    });
    const toggleBox = (await toggle.boundingBox())!;
    const toolsBox = (await readingTools.boundingBox())!;
    expect(toolsBox.x + toolsBox.width / 2).toBeCloseTo(
      toggleBox.x + toggleBox.width / 2,
      0
    );
    expect(toolsBox.y).toBeCloseTo(toggleBox.y + toggleBox.height, 0);
    await citedReader.screenshot({
      path: info.outputPath('connection-reading-toolbar-maximized.png'),
    });
    await header.getByRole('button', { name: 'Restore bottom panel' }).click();
  }
  await words.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const connections = page.getByRole('dialog', { name: 'Passage connections' });
  await connections.getByRole('tab', { name: 'Files' }).click();
  await expect(
    connections.getByRole('button', { name: 'Reading notes' })
  ).toBeVisible();
  await connections
    .getByRole('button', { name: 'Cancel', exact: true })
    .click();
  await startLink();
  await page.evaluate(() => history.back());
  await expect(interruption).toBeVisible();
  await interruption.getByRole('button', { name: 'Keep selecting' }).click();
  await page
    .getByRole('button', { name: 'Minimize window', exact: true })
    .click();
  await expect(interruption).toBeVisible();
  await interruption.getByRole('button', { name: 'Keep selecting' }).click();
  await expect(editor).toHaveAttribute('contenteditable', 'false');
  if (!hasTouch) {
    await page.getByText('Dashboard', { exact: true }).first().click();
    await expect(interruption).toBeVisible();
    await interruption.getByRole('button', { name: 'Keep selecting' }).click();
  }
  await expect(page).toHaveURL(/suhuf\/connections/);
  await page.evaluate(() => history.back());
  await interruption
    .getByRole('button', { name: 'Cancel selection', exact: true })
    .click();
  await expect(page).not.toHaveURL(/selection-check=1/);
  await expect(editor).toHaveAttribute('contenteditable', 'true');
  await page.evaluate(() => history.forward());
  await expect(page).toHaveURL(/selection-check=1/);
});

test('Document links use the read-only opposite pane and restore cancelled selection', async ({
  page,
  hasTouch,
}, info) => {
  const fileId = 'b'.repeat(24);
  const destinationId = 'c'.repeat(24);
  const destinationBlock = '798cf6cb-9490-4432-b115-e76a8a090e6b';
  let targetText = 'Linked study passage ' + 'reading context '.repeat(30);
  const firstDestinationLoad = Promise.withResolvers<void>();
  let failDestinationLoad = true;
  const state = await setup(
    page,
    hasTouch ? 'light' : 'dark',
    {
      layout: { isBottomTabOpen: false },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'user',
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs: [
            {
              id: `file:${fileId}`,
              fileType: 'user',
              source: fileId,
              name: 'Reading notes',
            },
          ],
        },
      ],
    },
    true
  );
  await page.route(`**/resources/${destinationId}/content`, async (route) => {
    if (failDestinationLoad) {
      await firstDestinationLoad.promise;
      failDestinationLoad = false;
      return route.fulfill({ status: 503, json: { message: 'Try again' } });
    }
    return route.fulfill({
      json: {
        schemaVersion: 1,
        revision: 0,
        content: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              attrs: { id: destinationBlock },
              content: [{ type: 'text', text: targetText }],
            },
          ],
        },
      },
    });
  });
  await page.route(`**/resources/${destinationId}`, (route) =>
    route.fulfill({
      json: { path: 'my-files/Moved/Renamed notes', fileFormat: 'document' },
    })
  );
  await page.route('**/resources/search?**', (route) =>
    route.fulfill({
      json: {
        matches: [
          {
            _id: destinationId,
            type: 'file',
            fileFormat: 'document',
            name: 'Study notes',
            path: 'my-files/Study notes',
          },
        ],
        hasMore: false,
      },
    })
  );
  await page.route(`**/resources/${destinationId}/backlinks`, async (route) => {
    return route.fulfill({
      json: [
        {
          id: fileId,
          name: 'Reading notes',
          blockId: '3e497128-bfb2-46fb-915e-12efcb564ab1',
        },
      ],
    });
  });
  const editor = page.getByRole('textbox', { name: 'Document text' });
  await expect(
    page.getByRole('button', { name: 'Links', exact: true })
  ).toHaveCount(0);
  async function chooseDocument(waitForContent = true, repair = false) {
    if (repair) {
      await page
        .getByRole('dialog', { name: 'Repair reference' })
        .getByRole('button', { name: 'Choose Document' })
        .click();
    } else {
      await editor.press('Control+A');
      const link = page.getByRole('button', { name: 'Link', exact: true });
      if (!(await link.isVisible()))
        await page.getByRole('button', { name: 'More document tools' }).click();
      await link.click();
      await page.getByRole('tab', { name: 'Source', exact: true }).click();
      await page.getByRole('button', { name: 'Document', exact: true }).click();
    }
    const chooser = page.getByRole('region', {
      name: 'Right pane',
      exact: true,
    });
    await expect(
      page.getByRole('dialog', { name: 'Link to Document' })
    ).toHaveCount(0);
    await expect(editor).toHaveAttribute('contenteditable', 'false');
    await chooser.getByRole('combobox', { name: 'Source Document' }).click();
    await page.getByRole('textbox', { name: 'Search My Files' }).fill('Study');
    await page
      .getByRole('option', { name: 'Study notes', exact: true })
      .click();
    if (waitForContent)
      await expect(chooser.getByRole('document')).toHaveAttribute(
        'contenteditable',
        'false'
      );
    await expect(
      chooser.getByRole('spinbutton', { name: 'Destination line' })
    ).toBeEmpty();
    await expect(
      chooser.getByRole('spinbutton', { name: 'Destination column' })
    ).toBeEmpty();
    await expect(chooser.getByText('My reflection', { exact: true })).toHaveCSS(
      'text-overflow',
      'ellipsis'
    );
    const lineBox = (await chooser
      .getByRole('spinbutton', {
        name: 'Destination line',
      })
      .boundingBox())!;
    const cancelBox = (await chooser
      .getByRole('button', {
        name: 'Cancel',
        exact: true,
      })
      .boundingBox())!;
    expect(lineBox.x + lineBox.width).toBeLessThan(cancelBox.x);
    return chooser;
  }
  const cancelled = await chooseDocument(false);
  try {
    await expect(cancelled.locator('[data-loading-ring]')).toBeVisible();
  } finally {
    firstDestinationLoad.resolve();
  }
  await expect(
    cancelled.getByText('Oops! Something went wrong.', { exact: true })
  ).toBeVisible();
  await cancelled
    .getByRole('button', { name: 'Retry loading text', exact: true })
    .click();
  await expect(cancelled.getByRole('document')).toHaveAttribute(
    'contenteditable',
    'false'
  );
  const resize = page.getByRole('separator', {
    name: 'Resize workspace split',
    exact: true,
  });
  const originalSize = Number(await resize.getAttribute('aria-valuenow'));
  const savedRatio = JSON.stringify(
    state.config.layout?.[hasTouch ? 'mobileSplitRatio' : 'splitRatio']
  );
  await resize.press(hasTouch ? 'ArrowUp' : 'ArrowLeft');
  await expect(resize).toHaveAttribute(
    'aria-valuenow',
    String(originalSize - 5)
  );
  expect(
    JSON.stringify(
      state.config.layout?.[hasTouch ? 'mobileSplitRatio' : 'splitRatio']
    )
  ).toBe(savedRatio);
  await cancelled
    .getByRole('spinbutton', { name: 'Destination column' })
    .fill('1');
  await expect(
    cancelled.getByRole('button', { name: 'Add link', exact: true })
  ).toBeDisabled();
  await cancelled.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(editor).toHaveAttribute('contenteditable', 'true');
  await expect(
    cancelled.getByText('Choose link destination', { exact: true })
  ).toHaveCount(0);
  expect(state.config.layout?.isSplit ?? false).toBe(false);
  await expect
    .poll(() => editor.evaluate(() => window.getSelection()?.toString()))
    .toBe('My reflection');
  expect(documentCitations(state.savedDocument().content)).toHaveLength(0);
  const chooser = await chooseDocument();
  const destinationControls = chooser.getByRole('region', {
    name: 'Choose link destination',
  });
  await expect(destinationControls).toHaveCSS(
    'background-color',
    hasTouch ? 'rgb(229, 229, 229)' : 'rgb(24, 24, 24)'
  );
  await expect(
    chooser.locator('[data-document-canvas]').locator('..')
  ).toHaveCSS(
    'background-color',
    hasTouch ? 'rgb(255, 255, 255)' : 'rgb(31, 31, 31)'
  );
  await expect(resize).toHaveAttribute('aria-valuenow', String(originalSize));
  const commonWidth = (await chooser.boundingBox())!.width;
  expect((await chooser.boundingBox())!.width).toBeCloseTo(commonWidth, 0);
  await chooser
    .getByRole('spinbutton', { name: 'Destination line' })
    .fill('999');
  await expect(
    chooser.getByRole('button', { name: 'Add link', exact: true })
  ).toBeDisabled();
  await chooser
    .getByRole('spinbutton', { name: 'Destination column' })
    .fill('1');
  await expect(
    chooser.getByRole('button', { name: 'Add link', exact: true })
  ).toBeDisabled();
  await chooser.getByRole('spinbutton', { name: 'Destination line' }).fill('1');
  await chooser
    .getByRole('spinbutton', { name: 'Destination column' })
    .fill('2');
  await chooser
    .getByRole('document')
    .locator('p')
    .evaluate((paragraph) => {
      const range = document.createRange();
      range.setStart(paragraph.firstChild!, 70);
      range.setEnd(paragraph.firstChild!, 75);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
  await expect(
    chooser.getByRole('spinbutton', { name: 'Destination line' })
  ).toHaveValue('1');
  await expect(
    chooser.getByRole('spinbutton', { name: 'Destination column' })
  ).toHaveValue('71');
  await expect(
    chooser.getByRole('button', { name: 'Add link', exact: true })
  ).toBeEnabled();
  await resize.press(hasTouch ? 'ArrowUp' : 'ArrowLeft');
  await expect(resize).toHaveAttribute(
    'aria-valuenow',
    String(originalSize - 5)
  );
  const selectedLine = await chooser
    .getByRole('spinbutton', { name: 'Destination line' })
    .inputValue();
  expect(selectedLine).toBe('1');
  await expect(
    chooser.getByRole('spinbutton', { name: 'Destination column' })
  ).toHaveValue('71');
  await expect(chooser.locator('[data-document-line-number]')).toHaveText([
    '1',
  ]);
  await expect(
    chooser.locator('[data-document-line-number][data-active]')
  ).toHaveText(selectedLine);
  await expect(
    chooser.getByRole('button', { name: 'Add link', exact: true })
  ).toBeEnabled();
  await page.screenshot({ path: info.outputPath('document-link-pane.png') });
  await chooser.getByRole('button', { name: 'Add link', exact: true }).click();
  await expect
    .poll(() => documentCitations(state.savedDocument().content).length)
    .toBe(1);
  expect(
    documentCitations(state.savedDocument().content)[0].citation.address
  ).toEqual({
    kind: 'document',
    fileId: destinationId,
    location: {
      blockId: destinationBlock,
      offset: 70,
      before: targetText.slice(46, 70),
      after: targetText.slice(70, 118),
    },
  });
  await page.getByRole('button', { name: 'Links', exact: true }).click();
  const documentLinks = page.getByRole('dialog', { name: 'Document links' });
  expect((await documentLinks.boundingBox())!.width).toBeLessThanOrEqual(261);
  expect(
    await documentLinks.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return (
        rect.top >= 0 &&
        rect.bottom <= innerHeight &&
        rect.left >= 0 &&
        rect.right <= innerWidth &&
        element.contains(
          document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2
          )
        )
      );
    })
  ).toBe(true);
  await expect(
    documentLinks.getByRole('img', { name: 'Outgoing link' })
  ).toBeVisible();
  await expect(
    documentLinks.getByRole('button', { name: 'Study notes' })
  ).toContainText('My reflection');
  const link = editor.locator('[data-document-citation]');
  await documentLinks.getByRole('button', { name: 'Study notes' }).click();
  const reader = page.getByRole('tabpanel', {
    name: 'Renamed notes',
    exact: true,
  });
  await expect(reader.getByRole('document')).toHaveText(targetText);
  await expect(
    reader.locator('[data-document-line-number][data-active]')
  ).toHaveCount(1);
  const text = reader.getByRole('document').locator('p');
  await expect(text).not.toHaveCSS(
    'color',
    hasTouch ? 'rgb(22, 101, 97)' : 'rgb(151, 237, 230)'
  );
  await expect(reader.getByRole('button', { name: 'Links' })).toHaveCount(0);
  await link.focus();
  const linkLabel = documentCitations(state.savedDocument().content)[0].citation
    .label;
  const linkTooltip = page.getByRole('tooltip', {
    name: linkLabel,
    exact: true,
  });
  await expect(linkTooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(linkTooltip).toBeHidden();
  targetText = 'Changed target text';
  await link.click();
  await expect(
    page.getByText('The linked Document location has changed.', { exact: true })
  ).toBeVisible();
  await page
    .getByRole('dialog', { name: 'Repair reference' })
    .getByRole('button', { name: 'Cancel' })
    .click();
  expect(
    documentCitations(state.savedDocument().content)[0].citation.address
  ).toMatchObject({
    kind: 'document',
    fileId: destinationId,
    location: { blockId: destinationBlock, offset: 70 },
  });
  await link.click();
  const wholeDocument = await chooseDocument(true, true);
  await wholeDocument
    .getByRole('button', { name: 'Add link', exact: true })
    .click();
  await expect
    .poll(
      () =>
        documentCitations(state.savedDocument().content)[0]?.citation.address
    )
    .toEqual({ kind: 'document', fileId: destinationId });
  await link.click();
  await expect(reader.getByRole('document')).toHaveText(targetText);
  await expect(
    reader.locator('[data-document-line-number][data-active]')
  ).toHaveCount(0);
  await page.route(`**/resources/${destinationId}/content`, (route) =>
    route.fulfill({ status: 404, json: { message: 'Document unavailable' } })
  );
  await link.click();
  const unavailable = page.getByRole('dialog', { name: 'Repair reference' });
  await expect(unavailable).toContainText(
    'The linked Document is unavailable.'
  );
  await unavailable.getByRole('button', { name: 'Cancel' }).click();
  expect(
    documentCitations(state.savedDocument().content)[0].citation.address
  ).toEqual({ kind: 'document', fileId: destinationId });
  await editor.press('Control+A');
  await editor.press('Backspace');
  await expect
    .poll(() => documentCitations(state.savedDocument().content))
    .toEqual([]);
  await expect(editor.locator('[data-document-citation]')).toHaveCount(0);
});

test('a full tab list still allows temporary book selection in an empty pane', async ({
  page,
}) => {
  const fileId = 'b'.repeat(24);
  const tabs = [
    {
      id: `file:${fileId}`,
      fileType: 'user' as const,
      source: fileId,
      name: 'Reading notes',
    },
    ...['indopak', 'sahih', 'ibn-kathir', 'other'].map((source) => ({
      id: `book:${source}`,
      fileType: 'reading' as const,
      source,
    })),
  ];
  const state = await setup(
    page,
    'dark',
    {
      layout: { isSplit: true, isBottomTabOpen: false },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'user',
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs,
        },
        {
          direction: 'right',
          active: false,
          fileType: 'none',
          activeTabId: null,
          tabs: [],
        },
      ],
    },
    true
  );
  const editor = page.getByRole('textbox', { name: 'Document text' });
  await editor.press('Control+A');
  await page.getByRole('button', { name: 'Link', exact: true }).click();
  await page.getByRole('tab', { name: 'Source', exact: true }).click();
  await page.getByRole('button', { name: 'Book', exact: true }).click();
  const chooser = page.getByRole('region', { name: 'Right pane' });
  await expect(chooser.getByText('Choose link destination')).toBeVisible();
  await chooser.getByRole('combobox', { name: 'Source book' }).click();
  await expect(
    page.getByRole('option', { name: 'Saheeh International' })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await chooser.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.route('**/resources/search?**', (route) =>
    route.fulfill({
      json: {
        matches: [
          {
            _id: 'c'.repeat(24),
            type: 'file',
            fileFormat: 'document',
            name: 'Study notes',
            path: 'my-files/Study notes',
          },
        ],
        hasMore: false,
      },
    })
  );
  await editor.press('Control+A');
  await page.getByRole('button', { name: 'Link', exact: true }).click();
  await page.getByRole('tab', { name: 'Source', exact: true }).click();
  await page.getByRole('button', { name: 'Document', exact: true }).click();
  await chooser.getByRole('combobox', { name: 'Source Document' }).click();
  await page.getByRole('textbox', { name: 'Search My Files' }).fill('Study');
  await expect(
    page.getByRole('option', { name: 'Study notes', exact: true })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await chooser.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(state.config.panels?.[0].tabs).toEqual(tabs);
  expect(state.config.panels?.[1].tabs).toEqual([]);
});

test('links selected Document text to an edition-independent Quran reference', async ({
  page,
}) => {
  const fileId = 'b'.repeat(24);
  const state = await setup(
    page,
    'dark',
    {
      layout: { isBottomTabOpen: false },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'user',
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs: [
            {
              id: `file:${fileId}`,
              fileType: 'user',
              source: fileId,
              name: 'Reading notes',
            },
          ],
        },
      ],
    },
    true
  );
  const editor = page.getByRole('textbox', { name: 'Document text' });
  await expect(editor).toBeVisible();
  await editor.press('Control+A');
  const link = page.getByRole('button', { name: 'Link', exact: true });
  if (!(await link.isVisible()))
    await page.getByRole('button', { name: 'More document tools' }).click();
  await link.click();
  await expect(
    page.getByRole('tab', { name: 'Ayah', exact: true })
  ).toHaveAttribute('aria-selected', 'true');
  const surah = page.getByRole('textbox', { name: 'Surah', exact: true });
  const ayah = page.getByRole('textbox', { name: 'Ayah', exact: true });
  const add = page.getByRole('button', { name: 'Add link', exact: true });
  await surah.fill('115');
  await expect(add).toBeDisabled();
  await expect(page.getByText('Use 1–114')).toBeVisible();
  await surah.fill('1');
  await ayah.fill('8');
  await expect(page.getByText('Use 1–7')).toBeVisible();
  await expect(add).toBeDisabled();
  await ayah.fill('1');
  await add.click();
  const reference = editor.getByRole('link', { name: 'My reflection' });
  await expect(reference).toBeVisible();
  await expect
    .poll(() =>
      documentCitations(state.savedDocument().content).map(
        ({ citation }) => citation.address
      )
    )
    .toEqual([{ kind: 'quran-reference', surah: 1, ayah: 1 }]);
  await reference.click();
  const chooser = page.getByRole('dialog', { name: 'Passage connections' });
  await expect(
    chooser.getByRole('checkbox', { name: /Arabic Quran/ })
  ).toBeVisible();
  await expect(
    chooser.getByRole('checkbox', { name: /Saheeh International/ })
  ).toBeVisible();
  await expect(
    chooser.getByRole('checkbox', { name: /Ibn Kathir/ })
  ).toBeVisible();
  await chooser.getByRole('tab', { name: 'Files' }).click();
  await expect(
    chooser.getByRole('button', { name: 'Reading notes' })
  ).toBeVisible();
  await chooser.getByRole('tab', { name: 'Books' }).click();
  await chooser
    .getByRole('checkbox', { name: /Saheeh International/ })
    .press('Space');
  await chooser.getByRole('button', { name: 'Open connections' }).click();
  await expect
    .poll(
      () =>
        state.config.connectionTargets?.[
          positionKey(['connections', 'book', 'sahih'])
        ]
    )
    .toEqual({ kind: 'book', uuid: 1 });
});

for (const createNew of [false, true]) {
  test(`Add to Document can ${createNew ? 'create a note in a folder and retry opening it' : 'find an existing note in My Files'}`, async ({
    page,
  }) => {
    const state = await setup(page, 'dark', undefined, true);
    const reader = page.getByRole('region', { name: 'Left pane', exact: true });
    const passage = reader
      .locator('[data-reading-ayah="1"] [data-reading-text]')
      .first();
    await expect(passage).toBeVisible();
    await passage.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    await page
      .getByRole('dialog', { name: 'Passage connections' })
      .getByRole('button', { name: 'Add to Document' })
      .click();
    const chooser = page.getByRole('dialog', { name: 'Add to Document' });
    const search = chooser.getByRole('textbox', { name: 'Search My Files' });
    await expect(
      chooser.getByText('Search My Files by Document or folder name.')
    ).toBeVisible();
    expect(state.folderRequests()).toBe(0);
    if (createNew) {
      await search.fill('Archive');
      await chooser.getByRole('button', { name: /Archive.*Research/ }).click();
      await chooser
        .getByRole('button', { name: 'New Document in Archive' })
        .click();
      const form = page.getByRole('dialog', { name: 'New file' });
      await form
        .getByRole('textbox', { name: 'File name' })
        .fill('Fresh notes');
      state.rejectPanelSave();
      const creation = page.waitForRequest(
        (request) =>
          request.method() === 'POST' &&
          new URL(request.url()).pathname === '/resources'
      );
      await form.getByRole('button', { name: 'Create', exact: true }).click();
      expect((await creation).postDataJSON()).toMatchObject({
        name: 'Fresh notes',
        path: 'my-files/Research/Archive',
        fileFormat: 'document',
      });
      await expect(chooser.getByRole('alert')).toBeVisible();
      expect(documentCitations(state.savedDocument().content)).toHaveLength(0);
      await chooser.getByRole('button', { name: 'Open Fresh notes' }).click();
      expect(state.documentCreates()).toBe(1);
    } else {
      await page.route(
        '**/suhuf/files/*/workspace',
        (route) =>
          route.fulfill({
            json: { suhufId: 'other-workspace', title: 'Evening study' },
          }),
        { times: 1 }
      );
      await search.fill('Reading notes');
      const result = chooser.getByRole('button', {
        name: /Reading notes.*Research.*Archive/,
      });
      await result.click();
      await expect(chooser.getByRole('alert')).toContainText(
        'already open in another Suhuf'
      );
      expect(documentCitations(state.savedDocument().content)).toHaveLength(0);
      await result.click();
    }
    await expect(chooser).toBeHidden();
    const writingPane = page.getByRole('region', {
      name: 'Right pane',
      exact: true,
    });
    await expect(
      writingPane.getByRole('button', { name: 'Arabic Quran · 1:1' })
    ).toBeVisible();
    await expect(passage).toBeVisible();
    await expect
      .poll(() => documentCitations(state.savedDocument().content).length)
      .toBe(1);
  });
}

test('a backlink scrolls to its paragraph on first open and when revisited', async ({
  page,
  hasTouch,
}) => {
  const citation: DocumentNode = {
    type: 'citation',
    attrs: {
      address: {
        source: 'indopak',
        edition: 'fixture-edition',
        kind: 'ayah',
        passage: '1',
      },
      label: 'Arabic Quran · 1:1',
    },
  };
  const paragraphs = Array.from({ length: 50 }, (_, index) => ({
    type: 'paragraph',
    attrs: { id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}` },
    content:
      index === 30
        ? [{ type: 'text', text: 'Citing paragraph' }, citation]
        : [{ type: 'text', text: `Study paragraph ${index + 1}` }],
  }));
  const state = await setup(
    page,
    hasTouch ? 'light' : 'dark',
    undefined,
    true,
    {
      schemaVersion: 1,
      revision: 1,
      content: { type: 'doc', content: paragraphs },
    }
  );

  const firstDocumentLoad = Promise.withResolvers<void>();
  await page.route(`**/resources/${'b'.repeat(24)}/content`, async (route) => {
    await firstDocumentLoad.promise;
    await route.fallback();
  });
  const header = page.getByTestId('suhuf-bottom-panel-header');
  await expect(header.getByRole('tab', { name: 'Reading notes' })).toHaveCount(
    0
  );
  const words = page
    .getByRole('region', { name: 'Left pane', exact: true })
    .locator('[data-reading-ayah="1"] [data-reading-text]')
    .first();
  async function followBacklink() {
    await expect(words).toBeVisible();
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    const chooser = page.getByRole('dialog', { name: 'Passage connections' });
    await chooser.getByRole('tab', { name: 'Files' }).click();
    await chooser.getByRole('button', { name: 'Reading notes' }).click();
  }

  const reader = page.getByRole('tabpanel', {
    name: 'Reading notes',
    exact: true,
  });
  try {
    await followBacklink();
    await expect(reader).toBeVisible();
    await expect(reader.getByRole('document')).toHaveCount(0);
  } finally {
    firstDocumentLoad.resolve();
  }
  const paragraph = reader.getByText('Citing paragraph', { exact: false });
  await expect(paragraph).toBeInViewport({ ratio: 0.5 });
  const targetKey = positionKey(['connections', 'file', 'b'.repeat(24)]);
  await expect
    .poll(() => state.config.connectionTargets?.[targetKey])
    .toEqual({ kind: 'file', blockId: paragraphs[30].attrs.id });
  const targetColor = hasTouch ? 'rgb(22, 101, 97)' : 'rgb(151, 237, 230)';
  await expect(paragraph).not.toHaveCSS('color', targetColor);
  const activeNumber = reader.locator(
    '[data-document-line-number][data-active]'
  );
  await expect(activeNumber).toHaveCount(1);
  await expect(activeNumber).toBeInViewport();
  const content = reader.getByRole('document');
  await expect(content).toHaveAttribute('contenteditable', 'false');
  await expect(reader.getByText(/^Ln \d+, Col \d+$/)).toHaveCount(0);

  const first = reader.getByText('Study paragraph 1', { exact: true });
  await first.scrollIntoViewIfNeeded();
  await expect(paragraph).not.toBeInViewport();
  await expect(first).not.toHaveCSS('color', targetColor);
  await header.getByRole('button', { name: 'Collapse bottom panel' }).click();
  await expect.poll(() => state.config.layout?.isBottomTabOpen).toBe(false);
  await page.reload();
  await header.getByRole('button', { name: 'Expand bottom panel' }).click();
  await expect(first).toBeInViewport();
  await expect(paragraph).not.toHaveCSS('color', targetColor);
  await expect(activeNumber).toHaveCount(1);

  const lineNumbers = reader.locator('[data-document-line-number]');
  await expect(lineNumbers.first()).toHaveText('1');
  await expect(lineNumbers.nth(1)).toHaveText('2');
  await expect(
    lineNumbers.first().locator('..').locator('[data-document-row-shade]')
  ).toHaveCount(0);
  const shade = lineNumbers
    .nth(1)
    .locator('..')
    .locator('[data-document-row-shade]');
  await expect(shade).toHaveCSS('opacity', '0.22');
  const lineBox = (await lineNumbers.nth(1).boundingBox())!;
  const shadeBox = (await shade.boundingBox())!;
  expect(lineBox.x).toBeLessThan(shadeBox.x);
  expect(lineBox.x + lineBox.width).toBeCloseTo(shadeBox.x, 0);
  await followBacklink();
  await expect(paragraph).toBeInViewport({ ratio: 0.5 });
});

test('Connections saves independent book and file scroll positions like work panes', async ({
  page,
}) => {
  const file = 'b'.repeat(24);
  const bookKey = positionKey(['connections', 'book', 'sahih']);
  const fileKey = positionKey(['connections', 'file', file]);
  const state = await setup(
    page,
    'dark',
    {
      layout: {
        isBottomTabOpen: true,
        bottomTab: `file:${file}`,
        connectionTabs: [
          { kind: 'book', source: 'sahih', name: 'Saheeh International' },
          { kind: 'file', source: file, name: 'Reading notes' },
        ],
      },
      panels: [
        {
          activeTabId: 'book:indopak',
          tabs: [
            { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
          ],
          direction: 'left',
          active: true,
          fileType: 'reading',
          source: 'indopak',
        },
      ],
      positions: { [bookKey]: { id: '1', uuid: 1, offset: 0 } },
      connectionTargets: { [bookKey]: { kind: 'book', uuid: 1 } },
    },
    true,
    {
      schemaVersion: 1,
      revision: 1,
      content: {
        type: 'doc',
        content: Array.from({ length: 50 }, (_, index) => ({
          type: 'paragraph',
          content: [{ type: 'text', text: `Study paragraph ${index + 1}` }],
        })),
      },
    }
  );
  const header = page.getByTestId('suhuf-bottom-panel-header');
  async function selectSource(name: string) {
    const tab = header.getByRole('tab', { name, exact: true });
    if (await tab.isVisible()) await tab.click();
    else {
      await header
        .getByRole('button', { name: 'More bottom panel tabs' })
        .click();
      await page
        .getByRole('dialog', { name: 'More bottom panel tabs' })
        .getByRole('button', { name, exact: true })
        .click();
    }
  }
  const document = page.getByRole('tabpanel', {
    name: 'Reading notes',
    exact: true,
  });
  const fileViewport = document.locator('[data-document-canvas]').locator('..');
  const bookViewport = page
    .getByRole('tabpanel', { name: 'Saheeh International', exact: true })
    .getByRole('region', { name: 'Book text' });

  await expect(document.getByRole('document')).toContainText(
    'Study paragraph 50'
  );
  await expect(fileViewport).toHaveJSProperty('scrollTop', 0);
  await fileViewport.evaluate((element) => {
    element.scrollTop = 350;
  });
  await expect(
    document.getByText('Study paragraph 1', { exact: true })
  ).not.toBeInViewport();
  await selectSource('Saheeh International');
  await expect.poll(() => state.config.positions?.[fileKey]?.offset).toBe(350);

  await expect(
    bookViewport.locator('[data-reading-ayah="1"]').first()
  ).toBeInViewport();
  await bookViewport.evaluate((element) => {
    element.scrollTop = 450;
  });
  await expect(
    bookViewport.locator('[data-reading-ayah="1"]').first()
  ).not.toBeInViewport();
  await selectSource('Reading notes');
  await expect(fileViewport).toHaveJSProperty('scrollTop', 350);
  await expect
    .poll(() => state.config.positions?.[bookKey]?.uuid ?? 0)
    .toBeGreaterThan(1);
  await selectSource('Saheeh International');
  await expect(bookViewport).toHaveJSProperty('scrollTop', 450);
  await bookViewport.evaluate((element) => {
    element.scrollTop = 600;
  });
  await expect(bookViewport).toHaveJSProperty('scrollTop', 600);
  const bookPosition = state.config.positions![bookKey];
  await header.getByRole('button', { name: 'Collapse bottom panel' }).click();
  await expect.poll(() => state.config.layout?.isBottomTabOpen).toBe(false);
  await expect
    .poll(() => state.config.positions?.[bookKey])
    .not.toEqual(bookPosition);
  await page.reload();
  await header.getByRole('button', { name: 'Expand bottom panel' }).click();
  await expect(bookViewport).toHaveJSProperty('scrollTop', 600);
  expect(state.config.connectionTargets?.[bookKey]).toEqual({
    kind: 'book',
    uuid: 1,
  });
  await bookViewport.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(
    bookViewport.locator('[data-reading-ayah="1"] [data-reading-text]').first()
  ).toHaveCSS('color', 'rgb(151, 237, 230)');
  await selectSource('Reading notes');
  await expect(fileViewport).toHaveJSProperty('scrollTop', 350);
});

test('Connections highlights the commentary covering a selected ayah', async ({
  page,
}) => {
  const key = positionKey(['connections', 'book', 'ibn-kathir']);
  await setup(page, 'dark', {
    layout: {
      isBottomTabOpen: true,
      bottomTab: 'book:ibn-kathir',
      connectionTabs: [
        { kind: 'book', source: 'ibn-kathir', name: 'Ibn Kathir' },
      ],
    },
    panels: [
      {
        activeTabId: 'book:indopak',
        tabs: [{ id: 'book:indopak', fileType: 'reading', source: 'indopak' }],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'indopak',
      },
    ],
    positions: { [key]: { id: 'ayah-2', uuid: 2, offset: 0 } },
    connectionTargets: { [key]: { kind: 'book', uuid: 2 } },
  });
  const reader = page.getByRole('tabpanel', {
    name: 'Ibn Kathir',
    exact: true,
  });
  await expect(
    reader
      .locator('[data-reading-selected-passage] [data-reading-text]')
      .first()
  ).toHaveCSS('color', 'rgb(151, 237, 230)');
  await expect(
    reader
      .locator('[data-reading-passage-uuid="1"] [data-reading-text]')
      .first()
  ).toHaveCSS('color', 'rgb(151, 237, 230)');
  await expect(
    reader
      .locator('[data-reading-passage-uuid="4"] [data-reading-text]')
      .first()
  ).not.toHaveCSS('color', 'rgb(151, 237, 230)');
});

for (const { theme, scenario } of [
  { theme: 'light', scenario: 'inactive tab' },
  { theme: 'dark', scenario: 'visible Document without an editing cursor' },
  { theme: 'dark', scenario: 'visible Document with an editing cursor' },
]) {
  test(`a saved citation opens its passage and links back with ${scenario} in ${theme}`, async ({
    page,
  }) => {
    const fileId = 'b'.repeat(24);
    const visible = scenario !== 'inactive tab';
    const editing = scenario === 'visible Document with an editing cursor';
    const fileTab = {
      id: `file:${fileId}`,
      fileType: 'user' as const,
      source: fileId,
      name: 'Reading notes',
    };
    const state = await setup(
      page,
      theme,
      {
        layout: { isBottomTabOpen: false, isSplit: visible },
        positions: {
          [positionKey(['file', fileId])]: {
            id: 'document',
            word: 1,
            offset: 0,
          },
        },
        panels: [
          {
            direction: 'left',
            active: true,
            fileType: 'reading',
            source: 'indopak',
            activeTabId: 'book:indopak',
            tabs: [
              {
                id: 'book:indopak',
                fileType: 'reading',
                source: 'indopak',
                name: 'Arabic Quran',
              },
              ...(!visible ? [fileTab] : []),
            ],
          },
          ...(visible
            ? [
                {
                  direction: 'right' as const,
                  active: false,
                  fileType: 'user' as const,
                  source: fileId,
                  activeTabId: fileTab.id,
                  tabs: [fileTab],
                },
              ]
            : []),
        ],
      },
      true
    );
    const left = page.getByRole('region', { name: 'Left pane', exact: true });
    const documentPane = visible
      ? page.getByRole('region', { name: 'Right pane', exact: true })
      : left;
    const editor = documentPane.getByRole('textbox', { name: 'Document text' });
    if (visible) await expect(editor).toBeVisible({ timeout: 15_000 });
    if (editing) {
      await editor.focus();
      for (let i = 0; i < 3; i++) await editor.press('ArrowRight');
      await expect(documentPane.getByLabel('Line 1, column 4')).toBeVisible();
      await editor.blur();
    }
    const passage = left
      .locator('[data-reading-ayah="1"] [data-reading-text]')
      .first();
    async function selectAyah() {
      await expect(passage).toBeVisible();
      await passage.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const selection = window.getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
      });
      return page.getByRole('dialog', { name: 'Passage connections' });
    }
    const connections = await selectAyah();
    await connections.getByRole('button', { name: 'Add to Document' }).click();
    const documentDialog = page.getByRole('dialog', {
      name: 'Add to Document',
    });
    await expect(documentDialog).toHaveCSS(
      'background-color',
      theme === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
    );
    await documentDialog.getByRole('button', { name: 'Reading notes' }).click();
    const citation = documentPane.getByRole('button', {
      name: 'Arabic Quran · 1:1',
    });
    await expect(citation).toBeVisible();
    await expect
      .poll(() => documentCitations(state.savedDocument().content).length)
      .toBe(1);
    const [paragraph] = state.savedDocument().content.content ?? [];
    expect(
      paragraph?.content?.map((part) =>
        part.type === 'text' ? part.text : part.type
      )
    ).toEqual(
      editing
        ? ['My ', 'citation', 'reflection']
        : ['My reflection', 'citation']
    );
    await page.mouse.move(0, 0);
    await citation.click();
    await expect
      .poll(() => state.config.layout?.bottomTab)
      .toBe('book:indopak');
    await expect
      .poll(
        () =>
          state.config.connectionTargets?.[
            positionKey(['connections', 'book', 'indopak'])
          ]
      )
      .toEqual({ kind: 'book', uuid: 1 });
    await expect(editor).toBeVisible();
    await left.getByRole('tab', { name: 'Arabic Quran', exact: true }).click();
    const backlinks = await selectAyah();
    await backlinks.getByRole('tab', { name: 'Files' }).click();
    await backlinks.getByRole('button', { name: 'Reading notes' }).click();
    await expect(
      page.getByRole('document', { name: 'Saved document text' })
    ).toContainText('reflection');
  });
}

test('Suhuf My Files keeps a file from another workspace closed', async ({
  page,
}) => {
  await setup(page, 'dark', {
    layout: { leftTab: 'files', isLeftTabOpen: true },
  });
  await page.route('**/suhuf/files/*/workspace', (route) =>
    route.fulfill({
      json: { suhufId: 'other-workspace', title: 'Evening study' },
    })
  );
  const files = page.getByRole('region', { name: 'My Files sidebar' });
  await files
    .getByRole('button', { name: 'Search My Files', exact: true })
    .click();
  await files
    .getByRole('textbox', { name: 'Search My Files' })
    .fill('Reading notes');
  await files
    .getByRole('button', { name: /Reading notes.*Research.*Archive/ })
    .click();
  await expect(
    page.getByText('This file is already open in another Suhuf.')
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Reading notes' })).toHaveCount(0);
  await expect(page.getByText('Evening study')).toHaveCount(0);
});

test('Suhuf finds nested folders and documents in My Files and Connections', async ({
  page,
}, info) => {
  const state = await setup(page, 'dark', {
    layout: {
      leftTab: 'files',
      isLeftTabOpen: true,
      sidebarWidth: 250,
      isBottomTabOpen: true,
      connectionTabs: [],
    },
  });
  const files = page.getByRole('region', { name: 'My Files sidebar' });
  const searchButton = files.getByRole('button', {
    name: 'Search My Files',
    exact: true,
  });
  const actions = files.getByRole('group', { name: 'My Files actions' });
  const actionButtons = actions.getByRole('button');
  await expect(actionButtons.first()).toHaveAccessibleName('Search My Files');
  const nextAction = actionButtons.nth(1);
  await expect(nextAction).toBeVisible();
  await expect(searchButton).toBeVisible();
  const triggerBox = (await searchButton.boundingBox())!;
  const nextActionBox = (await nextAction.boundingBox())!;
  const lastActionBox = (await actionButtons.last().boundingBox())!;
  const actionsBox = (await actions.boundingBox())!;
  const filesBox = (await files.boundingBox())!;
  expect(nextActionBox.x - (triggerBox.x + triggerBox.width)).toBeCloseTo(2, 0);
  expect(lastActionBox.x + lastActionBox.width).toBeCloseTo(
    actionsBox.x + actionsBox.width,
    0
  );
  expect(
    filesBox.x + filesBox.width - (actionsBox.x + actionsBox.width)
  ).toBeLessThan(20);
  await files.screenshot({
    path: info.outputPath('suhuf-my-files-search-button.png'),
  });
  await searchButton.click();
  const fileSearch = files.getByRole('textbox', { name: 'Search My Files' });
  await expect(fileSearch).toBeFocused();
  await expect(actions).toBeHidden();
  await expect(
    files.getByRole('button', { name: 'My Files', exact: true })
  ).toBeHidden();
  await fileSearch.fill('Arch');
  await expect(
    files.getByRole('button', { name: /Archive.*Research/ })
  ).toBeVisible();
  await files.screenshot({
    path: info.outputPath('suhuf-my-files-search.png'),
  });
  await files.getByRole('button', { name: /Archive.*Research/ }).click();
  await expect(
    files.getByRole('button', { name: 'Reading notes' })
  ).toBeVisible();
  await searchButton.click();
  await fileSearch.press('Escape');
  await expect(searchButton).toBeFocused();
  await expect(actions).toBeVisible();

  const header = page.getByTestId('suhuf-bottom-panel-header');
  const folderRequestsBeforeOpeningPicker = state.folderRequests();
  await header.getByRole('button', { name: 'Add sources' }).click();
  const picker = page.getByRole('dialog', { name: 'Connections sources' });
  await expectConnectionPickerContained(picker, 'Apply sources');
  const booksTab = picker.getByRole('tab', { name: 'Books', exact: true });
  const filesTab = picker.getByRole('tab', { name: 'Files', exact: true });
  await filesTab.click();
  await expect(
    picker.getByText('Search My Files by Document or folder name.')
  ).toBeVisible();
  expect(state.folderRequests()).toBe(folderRequestsBeforeOpeningPicker);
  await booksTab.click();
  await picker.getByRole('button', { name: 'Search sources' }).click();
  const bookSearch = picker.getByRole('textbox', { name: 'Search books' });
  await bookSearch.fill('Saheeh');
  await expect(picker.getByRole('checkbox')).toHaveCount(1);
  await expect(picker.getByText('My Files', { exact: true })).toBeHidden();
  await filesTab.click();
  const sourceSearch = picker.getByRole('textbox', { name: 'Search files' });
  await expect(sourceSearch).toHaveValue('Saheeh');
  await expect(picker.getByRole('checkbox')).toHaveCount(0);
  await sourceSearch.fill('Archive');
  const folderResult = picker.getByRole('button', {
    name: /Archive.*Research/,
  });
  await expect(folderResult.locator('svg path')).toHaveAttribute(
    'fill',
    'none'
  );
  await expect(folderResult.locator('svg path')).toHaveAttribute(
    'stroke',
    'currentColor'
  );
  await folderResult.click();
  await expect(sourceSearch).toHaveValue('');
  await expect(
    picker.getByRole('button', { name: /Reading notes.*Research.*Archive/ })
  ).toBeVisible();
  await sourceSearch.fill('missing');
  await expect(picker.getByText('No matching files or folders.')).toBeVisible();
  await sourceSearch.fill('Reading notes');
  const fileResult = picker.getByRole('button', {
    name: /Reading notes.*Research.*Archive/,
  });
  const fileIcon = fileResult.locator('svg');
  await expect(fileIcon).toHaveAttribute('viewBox', '0 0 24 24');
  await expect(fileIcon).toHaveAttribute('fill', 'none');
  await fileResult.click();
  await picker.getByRole('button', { name: 'Close connection search' }).click();
  await expect(
    picker.getByRole('textbox', { name: 'Search files' })
  ).toHaveCount(0);
  await expect(
    picker.getByRole('button', { name: 'Search sources' })
  ).toBeFocused();
  await picker.getByRole('button', { name: 'Apply sources' }).click();
  await expect
    .poll(() => state.config.layout?.connectionTabs)
    .toEqual([{ kind: 'file', name: 'Reading notes', source: 'b'.repeat(24) }]);
});

test('Connections scrolls across every supported book', async ({
  page,
}, info) => {
  test.setTimeout(150_000);
  const sources = ['indopak', 'sahih', 'ibn-kathir', ...hadithCollectionIds];
  const config: SuhufConfig = {
    layout: { isBottomTabOpen: true, connectionTabs: [] },
    positions: {},
  };
  await setup(page, 'dark', config);
  await page.route('**/books', (route) =>
    route.fulfill({
      json: sources.map((uuid, order) => ({
        uuid,
        label: uuid,
        order,
        readingStatus: 'ready',
      })),
    })
  );
  const longText = 'A reading fixture with enough text to scroll. '.repeat(140);
  const hadithText = {
    title: 'Scroll fixture',
    text: longText,
    grade: '',
    attribution: '',
    explanation: '',
    lessons: [],
  };
  await page.route('**/books/hadith/**', (route) => {
    const [, source, id] =
      new URL(route.request().url()).pathname.match(
        /\/books\/hadith\/([^/]+)(?:\/(\d+))?/
      ) ?? [];
    const entry = {
      id: 1,
      ar: hadithText,
      en: hadithText,
      englishStatus: 'available',
      grade: 'sahih',
      topics: [],
      reference: '',
      collections: [{ source, number: '3942' }],
      editions: { ar: 'fixture', en: 'fixture' },
    };
    return route.fulfill({ json: id ? entry : { items: [entry], next: null } });
  });
  await page.route('**/books/ibn-kathir?*', (route) =>
    route.fulfill({
      json: {
        data: [
          {
            _id: '1',
            uuid: 1,
            surahId: 'opening',
            ayahNumber: 1,
            passage: {
              uuid: 1,
              ayahNumber: 1,
              divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
              starts: [],
            },
            content: {
              text: '<p>' + longText + '</p>',
              tafsir: { from: '1:1', to: '1:1', endUuid: 1, passageId: 1 },
            },
          },
        ],
        hasNext: false,
        hasPrevious: false,
        nextCursor: null,
        prevCursor: null,
        anchorUuid: 1,
      },
    })
  );

  const measurements = [];
  for (const source of sources) {
    const hadith = hadithCollectionIds.some(
      (collection) => collection === source
    );
    config.layout!.connectionTabs = [{ kind: 'book', source, name: source }];
    config.layout!.bottomTab = 'book:' + source;
    config.positions = {
      [positionKey(['connections', 'book', source])]: {
        id: hadith ? 'hadith-en-1' : 'ayah-1',
        uuid: 1,
        offset: 0,
      },
    };
    await page.reload({ waitUntil: 'domcontentloaded' });
    const panel = page.getByRole('tabpanel', { name: source, exact: true });
    const text = panel.getByRole('region', { name: 'Book text' });
    await expect(text).toBeVisible();
    await expect
      .poll(() =>
        text.evaluate((element) => element.scrollHeight - element.clientHeight)
      )
      .toBeGreaterThan(160);
    const measurement = await text.evaluate(async (element) => {
      const startOffset = element.scrollTop;
      const frameIntervals: number[] = [];
      let lastFrame = await new Promise<number>(requestAnimationFrame);
      for (let frame = 0; frame < 8; frame++) {
        element.scrollTop += 20;
        const now = await new Promise<number>(requestAnimationFrame);
        frameIntervals.push(now - lastFrame);
        lastFrame = now;
      }
      return {
        distance: element.scrollTop - startOffset,
        maxFrameMs: Math.max(...frameIntervals),
      };
    });
    expect(measurement.distance, source).toBeGreaterThan(100);
    if (hadith) {
      await expect(
        panel.getByRole('region', { name: 'Hadith sidebar' })
      ).toHaveCount(0);
      await expect(
        panel.getByRole('navigation', { name: 'Hadith navigation' })
      ).toHaveCount(0);
      await expect(
        text.getByRole('button', { name: 'Read in Arabic' })
      ).toBeInViewport();
    }
    const mobileTools = page.getByRole('button', {
      name: 'Connection reading controls',
    });
    if (info.project.name === 'mobile') await mobileTools.click();
    const rail = page.getByRole('navigation', {
      name: 'Connection reading tools',
    });
    await expect(rail).toBeVisible();
    if (hadith) await expect(rail.getByText('#3942')).toHaveCount(0);
    const readFontSize = () =>
      text
        .locator('[data-reading-text]')
        .first()
        .evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize)
        );
    const originalSize = await readFontSize();
    await rail.getByRole('button', { name: 'Decrease text size' }).click();
    await expect.poll(readFontSize).toBeLessThan(originalSize);
    await rail.getByRole('button', { name: 'Increase text size' }).click();
    await expect.poll(readFontSize).toBeCloseTo(originalSize);
    measurements.push({ source, ...measurement });
  }
  await info.attach('connections-scroll', {
    body: JSON.stringify(measurements, null, 2),
    contentType: 'application/json',
  });
});

test('Connections keeps long Document results inside the picker', async ({
  page,
}) => {
  const matches = Array.from({ length: 45 }, (_, index) => ({
    id: String(index + 1).padStart(24, '0'),
    name: `Research Document ${index + 1} with a longer descriptive title`,
    blockId: `block-${index + 1}`,
    excerpt: 'A longer passage excerpt that must stay within the picker width.',
  }));
  await setup(page, 'dark', undefined, true, undefined, matches);
  const words = page
    .locator('[data-reading-ayah="1"] [data-reading-text]')
    .first();
  await expect(words).toBeVisible();
  await words.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const picker = page.getByRole('dialog', { name: 'Passage connections' });
  await picker.getByRole('tab', { name: 'Files', exact: true }).click();
  const results = picker.getByRole('tabpanel', { name: 'Files' });
  await expect(results.getByRole('button')).toHaveCount(matches.length);
  await expect(results).not.toContainText(matches[0].excerpt);
  expect(
    await results.evaluate(
      (element) => element.scrollHeight > element.clientHeight
    )
  ).toBe(true);
  await expect(results).toHaveClass(/suhuf-scrollbar/);
  expect(
    await results.evaluate((element) =>
      getComputedStyle(element, '::-webkit-scrollbar').getPropertyValue('width')
    )
  ).toBe('10px');
  await results
    .getByRole('button', { name: /Research Document 45/ })
    .scrollIntoViewIfNeeded();
  await expectConnectionPickerContained(picker, 'Open connections');
});

test('Add sources shows an error only after the five-source limit', async ({
  page,
}) => {
  await setup(page, 'dark', {
    layout: {
      isBottomTabOpen: true,
      connectionTabs: Array.from({ length: 5 }, (_, index) => ({
        kind: 'file',
        source: String(index + 1).repeat(24),
        name: `Note ${index + 1}`,
      })),
    },
    panels: [
      {
        activeTabId: 'book:indopak',
        tabs: [{ id: 'book:indopak', fileType: 'reading', source: 'indopak' }],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'indopak',
      },
    ],
  });
  await page
    .getByTestId('suhuf-bottom-panel-header')
    .getByRole('button', { name: 'Add sources' })
    .click();
  const picker = page.getByRole('dialog', { name: 'Connections sources' });
  await expect(picker.getByRole('alert')).toHaveCount(0);
  await picker
    .getByRole('checkbox', { name: /Saheeh International/ })
    .press('Space');
  await expect(picker.getByRole('alert')).toHaveText(
    'Choose no more than 5 sources.'
  );
  await expect(
    picker.getByRole('button', { name: 'Apply sources' })
  ).toBeDisabled();
  await picker
    .getByRole('checkbox', { name: /Saheeh International/ })
    .press('Space');
  await expect(picker.getByRole('alert')).toHaveCount(0);
});

test('Connections omits related book wording without covering its actions', async ({
  page,
}, info) => {
  await setup(page, 'dark');
  await page.route('**/suhuf/citations?**', (route) => {
    const source = new URL(route.request().url()).searchParams.get('source');
    if (source !== 'sahih' && source !== 'ibn-kathir') return route.fallback();
    return route.fulfill({
      json: {
        citation: {
          address: {
            source,
            edition: 'fixture-edition',
            kind: source === 'ibn-kathir' ? 'commentary' : 'ayah',
            passage: '1',
          },
          label: `${source} · 1:1`,
        },
        uuid: 1,
        quotationText:
          'A long source passage with enough words to wrap across many lines. '.repeat(
            12
          ),
        files: [],
      },
    });
  });
  const words = page
    .locator('[data-reading-ayah="1"] [data-reading-text]')
    .first();
  await expect(words).toBeVisible();
  await words.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const picker = page.getByRole('dialog', { name: 'Passage connections' });
  await expect(picker.getByRole('checkbox')).toHaveCount(2);
  await expect(picker).not.toContainText('A long source passage');
  await expectConnectionPickerContained(picker, 'Open connections');
  await info.attach('related-book-results', {
    body: await picker.screenshot({
      path: info.outputPath('related-book-results.png'),
    }),
    contentType: 'image/png',
  });
});

test('Persists separate book text sizes for both work panes and Connections', async ({
  page,
}, info) => {
  const state = await setup(page, 'dark', {
    layout: {
      isBottomTabOpen: true,
      isSplit: true,
      connectionTabs: [
        { kind: 'book', source: 'sahih', name: 'Saheeh International' },
      ],
      bottomTab: 'book:sahih',
    },
    panels: [
      {
        activeTabId: 'book:sahih',
        tabs: [{ id: 'book:sahih', fileType: 'reading', source: 'sahih' }],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'sahih',
      },
      {
        activeTabId: 'book:ibn-kathir',
        tabs: [
          {
            id: 'book:ibn-kathir',
            fileType: 'reading',
            source: 'ibn-kathir',
          },
        ],
        direction: 'right',
        active: false,
        fileType: 'reading',
        source: 'ibn-kathir',
      },
    ],
    positions: {
      [positionKey(['connections', 'book', 'sahih'])]: {
        id: 'ayah-1',
        uuid: 1,
        offset: 0,
      },
    },
  });
  const main = page.getByRole('region', { name: 'Left pane', exact: true });
  const other = page.getByRole('region', { name: 'Right pane', exact: true });
  const tafsirText = other.locator('[data-reading-text]').first();
  const connection = page
    .getByTestId('suhuf-bottom-panel-header')
    .locator('..')
    .getByRole('tabpanel', {
      name: 'Saheeh International',
    });
  const tools = page.getByRole('navigation', {
    name: 'Connection reading tools',
  });
  const mobile = info.project.name === 'mobile';
  const menu = page.getByRole('button', {
    name: 'Connection reading controls',
  });
  const mainText = main.locator('[data-reading-text]').first();
  const connectionText = connection.locator('[data-reading-text]').first();
  const initialSize = await mainText.evaluate(
    (element) => getComputedStyle(element).fontSize
  );
  await expect(connectionText).toHaveCSS(
    'font-size',
    `${parseFloat(initialSize) * 0.8}px`
  );
  await expect(tafsirText).toHaveCSS('font-size', '20px');
  await main.getByRole('button', { name: 'Increase text size' }).click();
  await expect(mainText).not.toHaveCSS('font-size', initialSize);
  const largerSize = await mainText.evaluate(
    (element) => getComputedStyle(element).fontSize
  );
  await expect(connectionText).toHaveCSS(
    'font-size',
    `${parseFloat(initialSize) * 0.8}px`
  );
  await expect(tafsirText).toHaveCSS('font-size', '20px');
  await expect
    .poll(() => state.config.readingFiles?.[readingFileKey('sahih')]?.textScale)
    .toBe(110);
  await other.getByRole('button', { name: 'Increase text size' }).click();
  await expect(tafsirText).toHaveCSS('font-size', '22px');
  await expect(mainText).toHaveCSS('font-size', largerSize);
  if (mobile) await menu.click();
  await expect(tools).toBeVisible();
  await tools.getByRole('button', { name: 'Increase text size' }).click();
  await expect(connectionText).toHaveCSS(
    'font-size',
    `${parseFloat(initialSize) * 0.9}px`
  );
  await expect(mainText).toHaveCSS('font-size', largerSize);
  const smallerSize = await connectionText.evaluate(
    (element) => getComputedStyle(element).fontSize
  );
  await expect
    .poll(
      () =>
        state.config.readingFiles?.[readingFileKey('sahih', 'connections')]
          ?.textScale
    )
    .toBe(90);
  const header = page.getByTestId('suhuf-bottom-panel-header');
  await header.getByRole('button', { name: 'Collapse bottom panel' }).click();
  await expect(tools).toBeHidden();
  await header.getByRole('button', { name: 'Expand bottom panel' }).click();
  if (mobile) await menu.click();
  await expect(tools).toBeVisible();
  await page.route('http://localhost:4005/windows', (route) =>
    route.fulfill({
      json: [
        {
          _id: 'window',
          type: 'Suhuf',
          typeId: { _id: 'connections', title: 'Study' },
        },
        ...Array.from({ length: 8 }, (_, index) => ({
          _id: `window-${index}`,
          type: 'Suhuf',
          typeId: { _id: `study-${index}`, title: `Study ${index + 1}` },
        })),
      ],
    })
  );
  await page.reload();
  await expect(mainText).toHaveCSS('font-size', largerSize);
  await expect(tafsirText).toHaveCSS('font-size', '22px');
  await expect(connectionText).toHaveCSS('font-size', smallerSize);
  if (mobile) await menu.click();
  await expect(tools).toBeVisible();
  const tabs = page.getByRole('navigation', { name: 'Open windows' });
  await expect
    .poll(() =>
      tabs.evaluate((element) => element.scrollWidth - element.clientWidth)
    )
    .toBeGreaterThan(0);
  const toolsBox = (await tools.boundingBox())!;
  expect(toolsBox.x).toBeGreaterThanOrEqual(
    (await connection.boundingBox())!.x
  );
  await tabs.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect
    .poll(() => tabs.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect(tools).toBeVisible();
  await expect(tools).toBeVisible();
});

test('Opening multiple connections at the tab limit replaces only the chosen sources', async ({
  page,
}) => {
  const tabs = ['Notes A', 'Notes B', 'Notes C', 'Notes D', 'Notes E'].map(
    (name, index) => ({
      kind: 'file' as const,
      source: String(index + 1).repeat(24),
      name,
    })
  );
  const state = await setup(page, 'light', {
    layout: { isBottomTabOpen: false, connectionTabs: tabs },
    panels: [
      {
        activeTabId: 'book:indopak',
        tabs: [{ id: 'book:indopak', fileType: 'reading', source: 'indopak' }],
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'indopak',
      },
    ],
  });
  const words = page
    .locator('[data-reading-ayah="1"] [data-reading-text]')
    .first();
  await expect(words).toBeVisible();
  await words.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  const chooser = page.getByRole('dialog', { name: 'Passage connections' });
  await chooser
    .getByRole('checkbox', { name: /Saheeh International/ })
    .press('Space');
  await chooser.getByRole('checkbox', { name: /Ibn Kathir/ }).press('Space');
  await chooser.getByRole('button', { name: 'Open connections' }).click();

  const replacement = page.getByRole('dialog', {
    name: 'Choose sources to close',
  });
  const confirm = replacement.getByRole('button', { name: 'Replace and open' });
  await expect(
    replacement.getByRole('checkbox', { checked: true })
  ).toHaveCount(5);
  await replacement.getByText('Notes B', { exact: true }).click();
  await expect(confirm).toBeDisabled();
  await replacement.getByText('Notes D', { exact: true }).click();
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(replacement).toBeHidden();
  await expect
    .poll(() => state.config.layout?.connectionTabs?.map((tab) => tab.source))
    .toEqual([
      tabs[0].source,
      tabs[2].source,
      tabs[4].source,
      'sahih',
      'ibn-kathir',
    ]);
  await expect.poll(() => state.config.layout?.bottomTab).toBe('book:sahih');
});

for (const mode of ['light', 'dark']) {
  test(`both Connections pickers use the Suhuf checkbox fill in ${mode}`, async ({
    page,
  }) => {
    await setup(page, mode);
    const background =
      mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)';
    const header = page.getByTestId('suhuf-bottom-panel-header');
    await header.getByRole('button', { name: 'Expand bottom panel' }).click();
    await header.getByRole('button', { name: 'Add sources' }).click();
    const sources = page.getByRole('dialog', { name: 'Connections sources' });
    const source = sources.getByRole('checkbox', { name: 'Arabic Quran' });
    await expect(source).not.toBeChecked();
    await expect(
      source.locator('..').locator('[data-part="control"]')
    ).toHaveCSS('background-color', background);
    await sources.getByRole('button', { name: 'Cancel' }).click();
    await expect(sources).toBeHidden();

    const words = page
      .locator('[data-reading-ayah="1"] [data-reading-text]')
      .first();
    await expect(words).toBeVisible();
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    const chooser = page.getByRole('dialog', { name: 'Passage connections' });
    const passage = chooser.getByRole('checkbox', {
      name: /Saheeh International/,
    });
    const control = passage.locator('..').locator('[data-part="control"]');
    await expect(control).toHaveCSS('background-color', background);
    await passage.press('Space');
    await expect(passage).toBeChecked();
    await expect(control).not.toHaveCSS('background-color', background);
  });

  test(`Connections waits for selection and preserves empty choices in ${mode}`, async ({
    page,
  }, info) => {
    const state = await setup(page, mode);
    const header = page.getByTestId('suhuf-bottom-panel-header');
    const addSource = header.getByRole('button', { name: 'Add sources' });
    const maximize = header.getByRole('button', {
      name: 'Maximize bottom panel',
    });
    const expand = header.getByRole('button', { name: 'Expand bottom panel' });
    const collapse = header.getByRole('button', {
      name: 'Collapse bottom panel',
    });
    const actionStyles = await maximize.evaluate((element) => {
      const styles = getComputedStyle(element);
      return {
        color: styles.color,
        width: styles.width,
        height: styles.height,
      };
    });
    for (const property of ['color', 'width', 'height'] as const) {
      await expect(addSource).toHaveCSS(property, actionStyles[property]);
      await expect(expand).toHaveCSS(property, actionStyles[property]);
    }
    const tabs = header.getByRole('tab', { includeHidden: true });
    await expect(tabs).toHaveCount(2);
    expect(state.folderRequests()).toBe(0);
    expect((await addSource.boundingBox())!.height).toBeCloseTo(
      (await header.boundingBox())!.height,
      0
    );
    await expect(header.getByRole('tab', { name: 'Arabic Quran' })).toHaveCount(
      0
    );
    await expect(expand).toHaveAttribute('aria-expanded', 'false');
    await expand.click();
    await expect(collapse).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.move(0, 0);
    for (const property of ['color', 'width', 'height'] as const) {
      await expect(collapse).toHaveCSS(property, actionStyles[property]);
    }
    await expect(
      page.getByText('Select a passage to see its connections.')
    ).toBeVisible();
    expect(state.bottomRequests()).toBe(0);
    await info.attach(`connections-empty-${mode}`, {
      body: await page.screenshot({
        path: info.outputPath('connections-empty.png'),
      }),
      contentType: 'image/png',
    });
    await collapse.click();
    await expect(expand).toHaveAttribute('aria-expanded', 'false');
    await expect(tabs).toHaveCount(2);
    await expand.click();
    const reader = page.getByRole('region', { name: 'Left pane', exact: true });
    const readingTools = reader.getByRole('navigation', {
      name: 'Reading tools',
      exact: true,
    });
    for (const button of [
      reader.getByRole('button', { name: 'List', exact: true }),
      readingTools.getByRole('button', { name: 'Select text' }),
    ]) {
      await expect(button.locator('svg')).toHaveCSS(
        'width',
        info.project.name === 'mobile' ? '13px' : '15px'
      );
    }
    await expect(
      readingTools.getByRole('button', { name: 'Increase text size' })
    ).toHaveCSS('font-size', info.project.name === 'mobile' ? '12px' : '14px');
    const words = reader
      .locator('[data-reading-ayah="1"] [data-reading-text]')
      .first();
    await expect(words).toBeVisible();
    await words.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    });
    const chooser = page.getByRole('dialog', {
      name: 'Passage connections',
      exact: true,
    });
    await expect(chooser).toBeVisible();
    await expectConnectionPickerContained(chooser, 'Open connections');
    await expect(
      chooser.getByRole('tab', { name: 'Books', exact: true })
    ).toHaveAttribute('aria-selected', 'true');
    await expect(chooser.getByRole('tab', { name: 'All' })).toHaveCount(0);
    const categories = chooser.getByRole('tablist', {
      name: 'Connection categories',
    });
    for (const tab of await categories.getByRole('tab').all()) {
      await expect
        .poll(async () =>
          tab.evaluate((element) => {
            const row = element.parentElement!.getBoundingClientRect();
            const bounds = element.getBoundingClientRect();
            return Math.max(
              Math.abs(bounds.top - row.top),
              Math.abs(bounds.height - row.height)
            );
          })
        )
        .toBeLessThanOrEqual(1);
    }
    await chooser.getByRole('button', { name: 'Search connections' }).click();
    const search = chooser.getByRole('textbox', { name: 'Search books' });
    await search.fill('Saheeh');
    await chooser.getByRole('tab', { name: 'Files', exact: true }).click();
    await expect(
      chooser.getByRole('textbox', { name: 'Search files' })
    ).toHaveValue('Saheeh');
    await expect(chooser.getByText('No connections found.')).toBeVisible();
    await chooser.getByRole('tab', { name: 'Books', exact: true }).click();
    const bookSearch = chooser.getByRole('textbox', { name: 'Search books' });
    await expect(bookSearch).toHaveValue('Saheeh');
    const openConnections = chooser.getByRole('button', {
      name: 'Open connections',
    });
    await expect(openConnections).toBeDisabled();
    await chooser
      .getByRole('checkbox', { name: /Saheeh International/ })
      .press('Space');
    await bookSearch.fill('Ibn Kathir');
    await chooser.getByRole('checkbox', { name: /Ibn Kathir/ }).press('Space');
    await bookSearch.clear();
    await expect(chooser.getByRole('checkbox', { checked: true })).toHaveCount(
      2
    );
    await info.attach(`passage-connections-${mode}`, {
      body: await chooser.screenshot({
        path: info.outputPath('passage-connections.png'),
      }),
      contentType: 'image/png',
    });
    expect(state.bottomRequests()).toBe(0);
    const releaseText = state.pauseText();
    await openConnections.click();
    await expect(chooser).toBeHidden();
    await expect
      .poll(
        () =>
          state.config.positions?.[
            positionKey(['connections', 'book', 'ibn-kathir'])
          ]?.uuid
      )
      .toBe(1);
    for (const source of ['sahih', 'ibn-kathir']) {
      await expect
        .poll(
          () =>
            state.config.connectionTargets?.[
              positionKey(['connections', 'book', source])
            ]
        )
        .toEqual({ kind: 'book', uuid: 1 });
    }
    await expect(
      page.getByRole('button', { name: /View selected passage/ })
    ).toHaveCount(0);
    const bottom = page.getByRole('tabpanel', {
      name: 'Saheeh International',
      exact: true,
    });
    try {
      const loader = bottom.getByRole('status', { name: 'Loading book text' });
      await expect(loader).toBeVisible();
      const contentArea = await bottom
        .getByRole('region', { name: 'Book text' })
        .boundingBox();
      const loadingArea = await loader.boundingBox();
      expect(loadingArea!.width).toBeCloseTo(contentArea!.width, 0);
      expect(loadingArea!.height).toBeCloseTo(contentArea!.height, 0);
      const ring = (await loader.locator('[data-loading-ring]').boundingBox())!;
      expect(ring.x + ring.width / 2).toBeCloseTo(
        contentArea!.x + contentArea!.width / 2,
        0
      );
      expect(ring.y + ring.height / 2).toBeCloseTo(
        contentArea!.y + contentArea!.height / 2,
        0
      );
      await info.attach(`connections-pending-${mode}`, {
        body: await page.screenshot({
          path: info.outputPath('connections-pending.png'),
        }),
        contentType: 'image/png',
      });
    } finally {
      releaseText();
    }
    await expect(
      bottom.getByRole('region', { name: 'Book text' })
    ).toContainText(/Translation\s+fixture\s+for\s+ayah\s+1\./, {
      useInnerText: true,
    });
    const selectedColor =
      mode === 'light' ? 'rgb(22, 101, 97)' : 'rgb(151, 237, 230)';
    await expect(
      bottom
        .locator('[data-reading-selected-passage] [data-reading-text]')
        .first()
    ).toHaveCSS('color', selectedColor);
    await expect(
      bottom.locator('[data-reading-ayah="2"] [data-reading-text]').first()
    ).not.toHaveCSS('color', selectedColor);
    await expect(
      bottom.getByRole('navigation', { name: 'Reading tools', exact: true })
    ).toHaveCount(0);
    const menu = page.getByRole('button', {
      name: 'Connection reading controls',
    });
    const mobile = info.project.name === 'mobile';
    if (mobile) {
      await expect(menu).toBeVisible();
      await menu.click();
    } else {
      await expect(menu).toBeHidden();
    }
    const toolbar = page.getByRole('navigation', {
      name: 'Connection reading tools',
    });
    await expect(toolbar).toBeVisible();
    const contentBounds = await bottom
      .getByRole('region', { name: 'Book text' })
      .boundingBox();
    expect(
      await bottom.getByRole('region', { name: 'Book text' }).boundingBox()
    ).toEqual(contentBounds);
    const toolbarBox = (await toolbar.boundingBox())!;
    if (!mobile) {
      const bottomInset =
        contentBounds!.y +
        contentBounds!.height -
        toolbarBox.y -
        toolbarBox.height;
      expect(bottomInset).toBeGreaterThanOrEqual(3);
      expect(bottomInset).toBeLessThanOrEqual(6);
      const larger = (await toolbar
        .getByRole('button', { name: 'Increase text size' })
        .boundingBox())!;
      const smaller = (await toolbar
        .getByRole('button', { name: 'Decrease text size' })
        .boundingBox())!;
      expect(smaller.y - larger.y - larger.height).toBeGreaterThanOrEqual(3);
    } else {
      expect(toolbarBox.y + toolbarBox.height).toBeLessThanOrEqual(
        (await menu.boundingBox())!.y
      );
    }
    const reference = toolbar.getByLabel('Surah 1, Ayah 1', { exact: true });
    await expect(reference).toBeVisible();
    await expect(reference).toHaveCSS(
      'font-size',
      info.project.name === 'mobile' ? '10px' : '12px'
    );
    if (info.project.name === 'desktop') {
      await reference.hover();
      const tooltip = page.getByRole('tooltip', { name: 'Surah 1, Ayah 1' });
      await expect(tooltip).toBeVisible();
      const trigger = (await reference.boundingBox())!;
      expect(
        (await tooltip.boundingBox())!.x + (await tooltip.boundingBox())!.width
      ).toBeLessThanOrEqual(trigger.x);
    }
    expect(await toolbar.getByRole('button').count()).toBeGreaterThanOrEqual(2);
    const increase = toolbar.getByRole('button', {
      name: 'Increase text size',
    });
    const decrease = toolbar.getByRole('button', {
      name: 'Decrease text size',
    });
    const increaseBox = (await increase.boundingBox())!;
    const decreaseBox = (await decrease.boundingBox())!;
    const referenceBox = (await reference.boundingBox())!;
    expect(increaseBox.y + increaseBox.height).toBeLessThanOrEqual(
      decreaseBox.y + 1
    );
    expect(decreaseBox.y + decreaseBox.height).toBeLessThanOrEqual(
      referenceBox.y + 1
    );
    await expect(toolbar).toHaveCSS('width', '34px');
    await expect(increase).toHaveCSS(
      'font-size',
      info.project.name === 'mobile' ? '12px' : '14px'
    );
    if (info.project.name === 'mobile') {
      for (const button of [increase, decrease]) {
        const target = (await button.boundingBox())!;
        expect(Math.round(target.width)).toBeGreaterThanOrEqual(28);
        expect(Math.round(target.height)).toBeGreaterThanOrEqual(28);
      }
    }
    const wordsInConnection = bottom.locator('[data-reading-text]').first();
    const arabicFontSize = await words.evaluate(
      (element) => getComputedStyle(element).fontSize
    );
    const initialFontSize = await wordsInConnection.evaluate(
      (element) => getComputedStyle(element).fontSize
    );
    await increase.click();
    await expect(wordsInConnection).not.toHaveCSS('font-size', initialFontSize);
    await expect(words).toHaveCSS('font-size', arabicFontSize);
    await decrease.click();
    await expect(wordsInConnection).toHaveCSS('font-size', initialFontSize);
    await info.attach(`connections-reading-controls-${mode}`, {
      body: await page.screenshot({
        path: info.outputPath('connection-reading-controls.png'),
      }),
      contentType: 'image/png',
    });
    if (mobile) {
      await menu.click();
      await expect(toolbar).toBeHidden();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
    }
    await expect(reader).toBeVisible();
    await expect(
      bottom.locator('[data-reading-text]').first()
    ).toBeInViewport();
    const footnoteControls = bottom.getByRole('group', {
      name: 'Translator footnotes controls',
    });
    const showFootnotes = footnoteControls.getByRole('button', {
      name: 'Show footnotes',
    });
    const hideFootnotes = footnoteControls.getByRole('button', {
      name: 'Hide footnotes',
    });
    await expect(showFootnotes).toBeVisible();
    await expect(
      bottom.getByRole('region', { name: 'Footnote text' })
    ).toBeHidden();
    await bottom
      .getByRole('button', { name: 'Read footnote 1 for ayah 1' })
      .click();
    const footnotes = bottom.getByRole('region', { name: 'Footnote text' });
    await expect(footnotes).toContainText('Fixture translator footnote.');
    const footnote = footnotes.getByText('Fixture translator footnote.');
    const readFootnoteSize = () =>
      footnote.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      );
    const initialFootnoteSize = await readFootnoteSize();
    if (mobile) await menu.click();
    await increase.click();
    await expect.poll(readFootnoteSize).toBeGreaterThan(initialFootnoteSize);
    await decrease.click();
    await expect.poll(readFootnoteSize).toBeCloseTo(initialFootnoteSize);
    if (mobile) await menu.click();
    const textBox = (await bottom
      .getByRole('region', { name: 'Book text' })
      .boundingBox())!;
    const notesBox = (await footnotes.boundingBox())!;
    expect(notesBox.x).toBeGreaterThanOrEqual(textBox.x + textBox.width);
    expect(notesBox.y).toBeLessThan(textBox.y + textBox.height);
    await footnotes.evaluate((element) => {
      element.scrollTop = 50;
    });
    await expect(footnotes).toHaveJSProperty('scrollTop', 50);
    const resize = bottom.getByRole('separator', { name: 'Resize footnotes' });
    const originalWidth = Number(await resize.getAttribute('aria-valuenow'));
    await resize.press('ArrowRight');
    await expect(resize).toHaveAttribute(
      'aria-valuenow',
      String(Math.round(Math.max(96, originalWidth - 16)))
    );
    const openStripBox = (await hideFootnotes.boundingBox())!;
    expect(openStripBox.height).toBeCloseTo(textBox.height, 0);
    await hideFootnotes.click({ position: { x: 10, y: 4 } });
    await expect(footnotes).toBeHidden();
    const closedStripBox = (await showFootnotes.boundingBox())!;
    expect(closedStripBox.height).toBeCloseTo(textBox.height, 0);
    await page.mouse.move(0, 0);
    await info.attach(`connections-footnotes-collapsed-${mode}`, {
      body: await bottom.screenshot({
        path: info.outputPath('connections-footnotes-collapsed.png'),
      }),
      contentType: 'image/png',
    });
    await showFootnotes.click({
      position: { x: 10, y: closedStripBox.height - 4 },
    });
    await expect(footnotes).toBeVisible();
    const readingSurface = bottom.getByRole('region', { name: 'Book text' });
    await expect(readingSurface).toHaveCSS(
      'background-color',
      await header
        .getByRole('tab', { selected: true })
        .evaluate((element) => getComputedStyle(element).backgroundColor)
    );

    await info.attach(`connections-reader-${mode}`, {
      body: await page.screenshot({
        path: info.outputPath('connections-reader.png'),
      }),
      contentType: 'image/png',
    });
    await header.getByRole('button', { name: 'Collapse bottom panel' }).click();
    await expect
      .poll(() => Object.keys(state.config.positions ?? {}).length)
      .toBeGreaterThan(0);
    state.failText(true);
    await page.reload();
    await header.getByRole('button', { name: 'Expand bottom panel' }).click();
    const retry = bottom.getByRole('button', { name: 'Retry loading text' });
    await expect(retry).toBeVisible({ timeout: 15_000 });
    await expect(retry).toBeInViewport({ ratio: 1 });
    const error = bottom.getByRole('alert');
    const content = (await bottom
      .getByRole('region', { name: 'Book text' })
      .boundingBox())!;
    const errorBox = (await error.boundingBox())!;
    expect(
      Math.abs(errorBox.x + errorBox.width / 2 - content.x - content.width / 2)
    ).toBeLessThan(2);
    expect(
      Math.abs(
        errorBox.y + errorBox.height / 2 - content.y - content.height / 2
      )
    ).toBeLessThan(2);
    await expect(error.locator('.chakra-alert__root')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)'
    );

    await info.attach(`connections-error-${mode}`, {
      body: await page.screenshot({
        path: info.outputPath('connections-error.png'),
      }),
      contentType: 'image/png',
    });
    state.failText(false);
    await retry.click();
    await expect(bottom.locator('[data-reading-text]').first()).toBeVisible();
    await header.getByRole('button', { name: 'Close source tab' }).click();
    await header.getByRole('button', { name: 'Close source tab' }).click();
    await expect(page.getByText('Add sources to Connections.')).toBeVisible();
    await expect.poll(() => state.config.layout?.connectionTabs).toEqual([]);
    await page.reload();
    await expect(header.getByRole('tab', { includeHidden: true })).toHaveCount(
      0
    );
    await expect(page.getByText('Add sources to Connections.')).toBeVisible();
    await header
      .getByRole('button', { name: 'Add sources', exact: true })
      .click();
    const picker = page.getByRole('dialog', { name: 'Connections sources' });
    await expect(
      picker.getByRole('tab', { name: 'Books', exact: true })
    ).toHaveAttribute('aria-selected', 'true');
    expect(state.folderRequests()).toBe(0);
    await picker.getByRole('button', { name: 'Search sources' }).click();
    await picker.getByRole('textbox', { name: 'Search books' }).fill('Saheeh');
    await picker.getByText('Saheeh International', { exact: true }).click();
    await picker.getByRole('button', { name: 'Apply sources' }).click();
    await expect(
      header.getByRole('tab', { name: 'Saheeh International' })
    ).toBeVisible();
    const add = header.getByRole('button', {
      name: 'Add sources',
      exact: true,
    });
    await expect(add).toHaveCSS('outline-style', 'none');
    await add.focus();
    await add.press('Enter');
    await expect(picker).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(add).toBeFocused();
  });
}
