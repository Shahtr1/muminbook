import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { familyTreeApi } from '../../packages/backend/src/features/family-tree/seed/familyTreeApi';
import { surahsApi } from '../../packages/backend/src/features/books/seed/surahsApi';
import { documentSaveSchema } from '../../packages/explorer/server/src/schemas/document.schema';
import { QuranDivisionType } from '../../packages/platform/core/src/reading/quran';
import type { NativeDocument } from '../../packages/platform/core/src/nativeDocument';
import { openSourceSchema } from '../../packages/suhuf/server/src/schemas/suhuf.schema';
import type { SuhufConfig } from '../../packages/suhuf/src/types';
import {
  fileTabId,
  readingFileKey,
} from '../../packages/suhuf/src/workspace/workspaceTabs';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';
import { defaultProductLimits } from '../../packages/platform/core/src/apps/workspaceLimits';
import { isSadaMedia, recitationMedia } from './fixtures/recitation-media';

const date = '2026-12-08T12:00:00Z';
const suhufMark = /^url\("data:image\/svg\+xml/;

test.beforeEach(async ({ page }) => {
  await page.route('http://localhost:4005/auth/csrf', (route) =>
    route.fulfill({ json: { csrfToken: 'visual-test-token' } })
  );
});

async function expectFullMuminbookLogo(scope: Page | Locator) {
  const logo = scope.getByRole('img', { name: 'Muminbook Logo', exact: true });
  await expect(logo).toBeVisible();
  await expect(logo).toHaveJSProperty('naturalWidth', 262);
  await expect(logo).toHaveJSProperty('naturalHeight', 61);
  return logo;
}

test('the complete Muminbook logo appears on every policy page', async ({
  page,
}) => {
  for (const path of ['/terms', '/privacy-policy', '/cookies']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expectFullMuminbookLogo(page);
  }
});

test('the complete Muminbook logo appears on account entry pages', async ({
  page,
}) => {
  for (const path of ['/register', '/password/forgot', '/password/reset']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expectFullMuminbookLogo(page);
  }
});

test('the signed-in navigation shows the compact mark on mobile', async ({
  page,
}) => {
  await mockAccount(page, {});
  const compact = page.viewportSize()!.width < 768;
  if (compact) await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  const header = page.getByRole('banner');
  if (compact) {
    const logo = header.getByRole('img', {
      name: 'Muminbook Logo',
      exact: true,
    });
    await expect(logo).toBeVisible();
    await expect(logo).toHaveJSProperty('naturalWidth', 72);
    await expect(logo).toHaveCSS('width', '45px');
  } else {
    await expectFullMuminbookLogo(header);
  }
  const themeBounds = await header
    .getByRole('button', { name: 'Toggle Dark Mode' })
    .boundingBox();
  expect(themeBounds!.x + themeBounds!.width).toBeLessThanOrEqual(
    page.viewportSize()!.width
  );
});

async function mockAccount(page: Page, fixtures: Record<string, unknown>) {
  const responses: Record<string, unknown> = {
    '/books/quran-recitations': [
      {
        id: '7',
        name: 'Mishary Rashid Alafasy',
        style: 'Murattal',
        qiraat: 'Hafs',
        beta: false,
      },
      {
        id: '174',
        name: 'Yasser ad-Dussary',
        style: 'Murattal',
        qiraat: 'Hafs',
        beta: true,
      },
    ],
    '/user': {
      _id: 'reader',
      name: 'Reader',
      email: 'reader@example.test',
      roles: ['user'],
    },
    '/windows': [],
    '/suhuf/quran-reading-preferences': {},
    '/suhuf/annotations': { items: [], nextCursor: null },
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    ...fixtures,
  };
  await page.route('http://localhost:4005/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (
      !Object.hasOwn(responses, path) &&
      route.request().method() === 'PATCH' &&
      /^\/suhuf\/[^/]+\/config$/u.test(path)
    ) {
      const workspace = responses[path.slice(0, -'/config'.length)] as
        { config?: SuhufConfig } | undefined;
      if (workspace) {
        const patch: SuhufConfig = route.request().postDataJSON();
        const previous = workspace.config;
        workspace.config = {
          ...previous,
          ...patch,
          layout: { ...previous?.layout, ...patch.layout },
          positions: { ...previous?.positions, ...patch.positions },
          readingFiles: { ...previous?.readingFiles, ...patch.readingFiles },
        };
        return route.fulfill({ json: workspace });
      }
    }
    if (
      !Object.hasOwn(responses, path) &&
      path.startsWith('/suhuf/files/') &&
      path.endsWith('/workspace')
    )
      return route.fulfill({ json: null });
    if (
      !Object.hasOwn(responses, path) &&
      /^\/books\/quran-recitations\/7\/\d+$/u.test(path)
    )
      return route.fulfill({
        json: {
          audioUrl: `https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/${path.split('/').at(-1)}.mp3`,
          timings: [],
        },
      });
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
}

function nativeDocument(text: string): NativeDocument {
  return {
    schemaVersion: 1,
    revision: 0,
    content: {
      type: 'doc',
      content: text.split('\n').map((line, index) => ({
        type: 'paragraph',
        attrs: {
          id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        },
        ...(line && { content: [{ type: 'text', text: line }] }),
      })),
    },
  };
}

async function screenshot(page: Page, name: string, stylePath?: string) {
  await expect(page).toHaveScreenshot(name, { stylePath });
}

async function reviewScreenshot(page: Page, name: string, stylePath?: string) {
  const path = test.info().outputPath(name);
  await page.screenshot({
    path,
    ...(stylePath && { style: readFileSync(stylePath, 'utf8') }),
  });
  await test.info().attach(name, { path, contentType: 'image/png' });
}

async function documentAction(
  page: Page,
  category: string | undefined,
  action: string,
  subgroup?: string
) {
  const toolbar = page.getByRole('group', { name: 'Document tools' });
  const direct = toolbar.getByRole('button', { name: action, exact: true });
  if (await direct.isVisible()) {
    await direct.click({ timeout: 8_000 });
    return;
  }
  const group =
    category && toolbar.getByRole('button', { name: category, exact: true });
  let popup: Locator;
  if (group && (await group.isVisible())) {
    await group.click();
    popup = page
      .getByRole('dialog', { name: category, exact: true })
      .and(page.locator('[data-state="open"]'));
  } else {
    await toolbar.getByRole('button', { name: 'More document tools' }).click();
    popup = page
      .getByRole('dialog', { name: 'More document tools', exact: true })
      .and(page.locator('[data-state="open"]'));
    if (category) {
      const section = popup.getByRole('button', {
        name: category,
        exact: true,
      });
      if ((await section.getAttribute('aria-expanded')) !== 'true')
        await section.click();
      await expect(section).toHaveAttribute('aria-expanded', 'true');
    }
  }
  await expect(popup).toBeVisible();
  if (subgroup) {
    const section = popup.getByRole('button', { name: subgroup, exact: true });
    const chevron = section.locator('[data-action-group-chevron]');
    await expect(chevron).toBeVisible();
    await expect(chevron).toHaveAttribute('data-state', 'closed');
    await expect(
      popup.getByRole('button', { name: action, exact: true })
    ).toBeHidden();
    await section.press('Enter');
    await expect(section).toHaveAttribute('aria-expanded', 'true');
    await expect(chevron).toHaveAttribute('data-state', 'open');
  }
  // Category expansion changes the row positions inside the scrollable menu.
  await popup.evaluate(async (element) => {
    await Promise.all(
      element
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished.catch(() => undefined))
    );
  });
  if (category === 'Font family') {
    await popup
      .getByRole('combobox', { name: 'Font family' })
      .selectOption({ label: action });
    await expect(popup).toBeHidden();
    return;
  }
  if (category === 'Text color') {
    await popup.getByRole('button', { name: action, exact: true }).click();
    await expect(popup).toBeHidden();
    return;
  }
  if (subgroup) {
    const path = test.info().outputPath('document-nested-tool-group.png');
    await popup.screenshot({ path });
    await test.info().attach('Nested document tools', {
      path,
      contentType: 'image/png',
    });
  }
  const item = popup.getByRole('button', { name: action, exact: true });
  if (action === 'Alternate row shading') {
    const selected = (await item.getAttribute('aria-pressed')) === 'true';
    const check = item.locator('[data-action-checked]');
    if (selected) await expect(check).toBeVisible();
    else await expect(check).toHaveCount(0);
    if (test.info().project.name === 'desktop') await page.mouse.move(0, 0);
    await expect(item).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await item.click({ timeout: 8_000 });
  await expect(popup).toBeHidden();
}

async function expectSuhufPaneHeader(page: Page, name: string) {
  const pane = page.getByRole('region', { name, exact: true });
  const header = pane.locator('[data-pane-tab-control]');
  await expect(header).toBeVisible();
  await expect
    .poll(async () => {
      const [paneBox, headerBox] = await Promise.all([
        pane.boundingBox(),
        header.boundingBox(),
      ]);
      return paneBox!.height - headerBox!.height;
    })
    .toBeGreaterThanOrEqual(0);
  for (const control of await header.getByRole('button').all()) {
    if (await control.isVisible())
      await expect(control).toBeInViewport({ ratio: 1 });
  }
}

async function selectSuhufTab(page: Page, pane: Locator, name: string) {
  const tab = pane.getByRole('tab', { name, exact: true });
  if (await tab.isVisible()) {
    await tab.click();
    return;
  }
  await pane
    .getByRole('button', { name: /More (left|right) pane tabs/ })
    .click();
  await page
    .getByRole('dialog', { name: /More (left|right) pane tabs/ })
    .getByRole('button', { name, exact: true })
    .click();
}

async function dragSuhufDivider(
  page: Page,
  divider: Locator,
  delta: { x: number; y: number },
  touch: boolean,
  { reverse = false }: { reverse?: boolean } = {}
) {
  const box = (await divider.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const endValue = await divider.evaluate(
    (element, { delta, reverse }) => {
      const vertical = element.getAttribute('aria-orientation') === 'vertical';
      const pixels = element
        .getAttribute('aria-valuetext')
        ?.endsWith(' pixels');
      const parent = element.parentElement!;
      const extent = vertical
        ? parent.clientWidth - element.offsetWidth
        : parent.clientHeight - element.offsetHeight;
      const distance = (vertical ? delta.x : delta.y) * (reverse ? -1 : 1);
      const current = Number(element.getAttribute('aria-valuenow'));
      const min = Number(element.getAttribute('aria-valuemin'));
      const max = Number(element.getAttribute('aria-valuemax'));
      const next = current + (pixels ? distance : (distance * 100) / extent);
      return String(Math.round(Math.max(min, Math.min(max, next))));
    },
    { delta, reverse }
  );
  const lineColor = () =>
    divider.evaluate(
      (element) => getComputedStyle(element, '::before').backgroundColor
    );
  const paneSize = () =>
    divider.evaluate((element) => {
      const pane = document.getElementById(
        element.getAttribute('aria-controls')!
      );
      const bounds = pane!.getBoundingClientRect();
      return element.getAttribute('aria-orientation') === 'vertical'
        ? bounds.width
        : bounds.height;
    });
  const initialPaneSize = await paneSize();
  const releaseWithoutJump = async (release: () => Promise<unknown>) => {
    // Chromium can acknowledge a touch move before delivering its preview.
    await expect(divider).toHaveAttribute('aria-valuenow', endValue);
    await expect
      .poll(async () => Math.abs((await paneSize()) - initialPaneSize))
      .toBeGreaterThan(0.5);
    const sizeBeforeRelease = await paneSize();
    const beforeRelease = await divider.evaluateHandle((element) => {
      const responsiveValue = element.getAttribute('aria-valuenow');
      const values: (string | null)[] = [];
      const observer = new MutationObserver((records) => {
        values.push(...records.map(({ oldValue }) => oldValue));
      });
      observer.observe(element, {
        attributeFilter: ['aria-valuenow'],
        attributeOldValue: true,
      });
      return { responsiveValue, values, observer };
    });
    await release();
    await expect(divider).not.toHaveAttribute('data-dragging');
    const { responsiveValue, values } = await beforeRelease.evaluate(
      async (record) => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        );
        record.observer.disconnect();
        return {
          responsiveValue: record.responsiveValue,
          values: record.values,
        };
      }
    );
    await beforeRelease.dispose();
    expect(values.every((value) => value === responsiveValue)).toBe(true);
    await expect(divider).toHaveAttribute('aria-valuenow', responsiveValue!);
    await expect
      .poll(async () => Math.abs((await paneSize()) - sizeBeforeRelease))
      .toBeLessThanOrEqual(1);
  };
  const vertical =
    (await divider.getAttribute('aria-orientation')) === 'vertical';
  expect(vertical ? box.width : box.height).toBe(6);
  expect(
    await divider.evaluate(
      (element) => getComputedStyle(element, '::before').inset
    )
  ).toBe(vertical ? '2px 1px' : '1px 2px');
  if (!touch) {
    await page.mouse.move(0, 0);
    await expect.poll(lineColor).toBe('rgba(0, 0, 0, 0)');
    await page.mouse.move(x, y);
    await expect.poll(lineColor).not.toBe('rgba(0, 0, 0, 0)');
    const accent = await lineColor();
    await page.mouse.down();
    await page.mouse.move(x + delta.x, y + delta.y, { steps: 6 });
    await expect(divider).toHaveAttribute('data-dragging', '');
    await expect.poll(lineColor).toBe(accent);
    await releaseWithoutJump(() => page.mouse.up());
    await page.mouse.move(0, 0);
    await expect.poll(lineColor).toBe('rgba(0, 0, 0, 0)');
    return;
  }
  const session = await page.context().newCDPSession(page);
  const offset = box.width < box.height ? { x: 6, y: 0 } : { x: 0, y: 6 };
  const start = { x: x + offset.x, y: y + offset.y };
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [start],
  });
  await expect(divider).toHaveAttribute('data-dragging', '');
  await expect.poll(lineColor).not.toBe('rgba(0, 0, 0, 0)');
  for (let step = 1; step <= 6; step++) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: start.x + (delta.x * step) / 6,
          y: start.y + (delta.y * step) / 6,
        },
      ],
    });
  }
  await releaseWithoutJump(() =>
    session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
  );
  await expect.poll(lineColor).toBe('rgba(0, 0, 0, 0)');
  await session.detach();
}

async function expectExplorerScrollbar(area: Locator, mode: 'light' | 'dark') {
  const gray = mode === 'dark' ? 'gray-600' : 'gray-500';
  const brand = mode === 'dark' ? 'brand-500' : 'brand-600';
  await expect(area).toHaveClass(/\bexplorer-scrollbar\b/);
  const styles = await area.evaluate(
    (element, tokens) => {
      const style = getComputedStyle(element);
      const expectedColor = [tokens.gray, tokens.brand].map((token) =>
        style.getPropertyValue(`--chakra-colors-${token}`).trim()
      );
      return {
        thumb: style.getPropertyValue('--explorer-scrollbar-thumb').trim(),
        expectedThumb: `color-mix(in srgb, ${expectedColor[0]} 75%, ${expectedColor[1]})`,
        display: getComputedStyle(element, '::-webkit-scrollbar').display,
        button: getComputedStyle(element, '::-webkit-scrollbar-button').display,
        track: getComputedStyle(element, '::-webkit-scrollbar-track')
          .backgroundColor,
      };
    },
    { gray, brand }
  );
  expect(styles.thumb.replaceAll(/\s/g, '')).toBe(
    styles.expectedThumb.replaceAll(/\s/g, '')
  );
  expect(styles.display).toBe('block');
  expect(styles.button).toBe('none');
  expect(styles.track).toBe('rgba(0, 0, 0, 0)');
}

async function expectFullTreeLabel(viewport: Locator, label: Locator) {
  await expect(label).toHaveCSS('white-space', 'nowrap');
  await expect(viewport).toHaveCSS('overflow-x', 'auto');
  await expect
    .poll(() =>
      viewport.evaluate((element) => element.scrollWidth - element.clientWidth)
    )
    .toBeGreaterThan(0);
  const viewportBox = (await viewport.boundingBox())!;
  const labelRight = async () => {
    const box = (await label.boundingBox())!;
    return box.x + box.width;
  };
  const viewportRight = viewportBox.x + viewportBox.width;
  expect(await labelRight()).toBeGreaterThan(viewportRight);
  await viewport.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect.poll(labelRight).toBeLessThanOrEqual(viewportRight + 1);
  await viewport.evaluate((element) => {
    element.scrollLeft = 0;
  });
}

async function expectRoomForCloseButton(message: Locator, close: Locator) {
  await expect(message).toBeVisible();
  await expect(close).toBeInViewport({ ratio: 1 });
  const messageBox = (await message.boundingBox())!;
  const closeBox = (await close.boundingBox())!;
  expect(closeBox.x - (messageBox.x + messageBox.width)).toBeGreaterThan(0);
}

test('Explorer arrows stay within file and folder history', async ({
  page,
}, info) => {
  await mockAccount(page, {
    '/books': [],
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/resources/trash': [],
  });
  await page.route(/^http:\/\/localhost:4005\/resources\?path=/, (route) => {
    const path = new URL(route.request().url()).searchParams.get('path');
    return route.fulfill({
      json:
        path === 'my-files'
          ? [{ _id: 'study', name: 'Study', type: 'folder' }]
          : [
              { _id: 'notes', name: 'Notes.txt', type: 'file' },
              { _id: 'reference', name: 'Reference.txt', type: 'file' },
            ],
    });
  });
  await page.goto('/library/books');
  const enterExplorer = page
    .getByRole('navigation', { name: 'Library views' })
    .getByRole('link', { name: 'My Files', exact: true });
  const back = page.getByRole('button', { name: 'Back', exact: true });
  const forward = page.getByRole('button', { name: 'Forward', exact: true });
  const currentFolder = page
    .getByRole('navigation', { name: 'Location' })
    .locator('[aria-current="page"]');
  const sidebar = page.getByRole('navigation', { name: 'Explorer navigation' });
  const expectFolder = async (path: string, name: string) => {
    await expect(page).toHaveURL(path);
    await expect(currentFolder).toHaveText(name);
  };
  const openSidebar = async () => {
    if (info.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    }
  };

  await enterExplorer.click();
  await expect(back).toBeDisabled();
  await expect(forward).toBeDisabled();
  const study = page.getByTestId('folder-item').getByText('Study', {
    exact: true,
  });
  await study.click();
  await expectFolder('/library/my-files/Study', 'Study');
  await expect(back).toBeEnabled();
  await back.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expectFolder('/library/my-files', 'My Files');
  await expect(back).toBeDisabled();
  await forward.click();
  await expectFolder('/library/my-files/Study', 'Study');

  await openSidebar();
  await sidebar.getByRole('link', { name: 'Recycle Bin' }).click();
  await expectFolder('/library/trash', 'Recycle Bin');
  await expect(forward).toBeDisabled();
  await back.click();
  await expectFolder('/library/my-files/Study', 'Study');
  await page.getByTestId('explorer-search-input').fill('Notes');
  await expect(page).toHaveURL('/library/my-files/Study?q=Notes');
  await expect(page.getByTestId('file-item')).toHaveCount(1);
  await forward.click();
  await expectFolder('/library/trash', 'Recycle Bin');
  await back.click();
  await expectFolder('/library/my-files/Study?q=Notes', 'Study');
  await back.click();
  await expectFolder('/library/my-files', 'My Files');
  await expect(back).toBeDisabled();

  await study.click();
  await expectFolder('/library/my-files/Study', 'Study');
  await expect(forward).toBeDisabled();
  await openSidebar();
  await sidebar.getByRole('link', { name: 'Books', exact: true }).click();
  await expect(page).toHaveURL('/library/books');
  await enterExplorer.click();
  await expect(back).toBeDisabled();
  await expect(forward).toBeDisabled();
});

test('creating a Suhuf immediately shows a disabled tab until the window opens', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const saved: {
    _id: string;
    type: string;
    typeId: { _id: string; title: string };
  }[] = [];
  const workspace = { _id: 'new-notes', title: 'Untitled Suhuf', config: {} };
  await mockAccount(page, {
    '/windows': saved,
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/suhuf/new-notes': workspace,
    '/books': [],
    '/books/quran-structure': {},
    '/books/surahs': [],
    '/books/juz': [],
  });
  const creation = Promise.withResolvers<void>();
  let requests = 0;
  await page.route('http://localhost:4005/suhuf', async (route) => {
    requests += 1;
    await creation.promise;
    saved.push({ _id: 'new-window', type: 'Suhuf', typeId: workspace });
    await route.fulfill({
      json: { suhufId: 'new-notes', windowId: 'new-window' },
    });
  });
  await page.goto('/dashboard');
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Suhuf', exact: true })
    .click();
  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const tab = bar.getByRole('button', { name: 'Untitled Suhuf', exact: true });
  try {
    await expect(tab).toBeDisabled();
    await expect(bar.locator('[data-window-tab-loading]')).toBeVisible();
    await expect.poll(() => requests).toBe(1);
  } finally {
    creation.resolve();
  }
  await expect(page).toHaveURL('/suhuf/new-notes');
  await expect(
    page.getByRole('region', { name: 'Suhuf welcome' })
  ).toBeVisible();
  await expect(tab).toBeEnabled();
  await expect(bar.locator('[data-window-tab]')).toHaveCount(1);
});

test('window tabs show pending rename and close until their requests settle', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const saved = [
    {
      _id: 'window-1',
      type: 'Suhuf',
      typeId: { _id: 'study', title: 'Study notes' },
    },
    {
      _id: 'window-2',
      type: 'Suhuf',
      typeId: { _id: 'other', title: 'Other notes' },
    },
  ];
  await mockAccount(page, {
    '/windows': saved,
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/suhuf/study': { _id: 'study', title: 'Renamed notes', config: {} },
    '/books': [],
    '/books/quran-structure': {},
    '/books/surahs': [],
    '/books/juz': [],
  });
  const rename = Promise.withResolvers<void>();
  await page.route(
    'http://localhost:4005/suhuf/study/rename',
    async (route) => {
      await rename.promise;
      saved[0].typeId.title = route.request().postDataJSON().title;
      await route.fulfill({ json: { message: 'Renamed' } });
    }
  );
  let close = Promise.withResolvers<void>();
  let closeAttempts = 0;
  await page.route('http://localhost:4005/windows/window-1', async (route) => {
    const attempt = ++closeAttempts;
    await close.promise;
    if (attempt === 1) {
      await route.fulfill({
        status: 409,
        json: { message: 'Unable to close window' },
      });
      return;
    }
    saved.shift();
    await route.fulfill({ json: {} });
  });
  await page.goto('/dashboard');
  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const tab = bar.locator('[data-window-tab]').first();
  const checkBusy = async (action: 'renaming' | 'closing') => {
    await expect(tab).toHaveAttribute('data-window-pending', action);
    await expect(tab.locator('[data-window-tab-loading]')).toBeVisible();
    for (const name of [
      /^Study notes$|^Renamed notes$/,
      'Rename window',
      'Delete window',
    ]) {
      await expect(tab.getByRole('button', { name })).toBeDisabled();
    }
    await expect(
      bar.getByRole('button', { name: 'Other notes' })
    ).toBeEnabled();
  };
  await tab.getByRole('button', { name: 'Rename window' }).click();
  const title = tab.getByRole('textbox', { name: 'Window title' });
  await title.fill('Renamed notes');
  await title.press('Enter');
  try {
    await checkBusy('renaming');
  } finally {
    rename.resolve();
  }
  await expect(
    tab.getByRole('button', { name: 'Renamed notes' })
  ).toBeEnabled();

  const requestClose = async () => {
    await tab.getByRole('button', { name: 'Delete window' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Yes' }).click();
  };
  for (const attempt of [1, 2]) {
    close = Promise.withResolvers<void>();
    if (attempt === 1) await requestClose();
    else {
      await tab.getByRole('button', { name: 'Renamed notes' }).click();
      await expect(page).toHaveURL('/suhuf/study');
      await page
        .getByRole('button', { name: 'Close window', exact: true })
        .click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Yes' })
        .click();
      await expect(page).toHaveURL('/dashboard');
    }
    try {
      await checkBusy('closing');
      await expect.poll(() => closeAttempts).toBe(attempt);
    } finally {
      close.resolve();
    }
    if (attempt === 1) {
      await expect(
        tab.getByRole('button', { name: 'Renamed notes' })
      ).toBeEnabled();
      await expect(tab.locator('[data-window-tab-loading]')).toHaveCount(0);
    }
  }
  await expect(bar.getByRole('button', { name: 'Renamed notes' })).toHaveCount(
    0
  );
  await expect(bar.getByRole('button', { name: 'Other notes' })).toBeEnabled();
});

for (const mode of ['light', 'dark'] as const) {
  test(`Explorer warms covers and keeps the book visible in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    testInfo.setTimeout(60_000);
    await page.addInitScript(
      (colorMode) => localStorage.setItem('chakra-ui-color-mode', colorMode),
      mode
    );
    await mockAccount(page, {});
    const catalog = Promise.withResolvers<void>();
    await page.route('http://localhost:4005/books', async (route) => {
      await catalog.promise;
      await route.fulfill({
        json: [
          {
            _id: 'quran',
            uuid: 'indopak',
            label: 'The Quran',
            description: 'Read the Quran in its original Arabic.',
            image: 'quran-cover.jpg',
            coverColor: '#164c41',
            createdAt: '2026-01-01T00:00:00Z',
          },
        ],
      });
    });
    const covers = Promise.withResolvers<void>();
    const requested = new Set<string>();
    await page.route(/\/book-covers\/[^/?]+\.(jpg|png)$/, async (route) => {
      requested.add(new URL(route.request().url()).pathname.split('/').at(-1)!);
      await covers.promise;
      await route.continue();
    });
    try {
      await page.goto('/library/books', { waitUntil: 'domcontentloaded' });
      await expect
        .poll(() => [...requested], { timeout: 20_000 })
        .toEqual(
          expect.arrayContaining([
            'quran-cover.jpg',
            'sahih-int-cover.jpg',
            'sahih-bukhari-cover.jpg',
          ])
        );
      await expect(page.getByTestId('explorer-loading')).toBeVisible();
      const book = page.getByTestId('explorer-reading-book');
      await expect(book).toHaveCount(0);

      catalog.resolve();
      await expect(book).toBeVisible();
      await expect(
        book.getByText('Read the Quran in its original Arabic.')
      ).toBeVisible();
      if (mode === 'dark') {
        await expect(book.locator('.page > li').first()).toHaveCSS(
          'background-image',
          /rgb\(212, 196, 168\)/
        );
      }
      const cover = book.getByRole('img', { name: 'The Quran' });
      await expect(cover).toHaveCSS('opacity', '0');
      await expect(cover.locator('..')).toHaveCSS(
        'background-color',
        'rgb(22, 76, 65)'
      );
      const coverSize = await cover.boundingBox();
      await book.screenshot({ path: testInfo.outputPath('cover-pending.png') });

      covers.resolve();
      await expect(cover).toHaveCSS('opacity', '1');
      expect(await cover.boundingBox()).toEqual(coverSize);
      await book.screenshot({ path: testInfo.outputPath('cover-ready.png') });
    } finally {
      catalog.resolve();
      covers.resolve();
    }
  });
}

for (const mode of ['light', 'dark'] as const) {
  test(`email verification asks for confirmation in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    const token = 'a'.repeat(64);
    await page.addInitScript(
      (colorMode) => localStorage.setItem('chakra-ui-color-mode', colorMode),
      mode
    );
    const methods: string[] = [];
    await page.route('http://localhost:4005/auth/email/verify', (route) => {
      methods.push(route.request().method());
      expect(route.request().postDataJSON()).toEqual({
        verificationCode: token,
      });
      return route.fulfill({ json: { message: 'Email verified' } });
    });

    await page.goto(`/email/verify/${token}`);
    const verify = page.getByRole('button', { name: 'Verify email' });
    await expect(verify).toBeInViewport();
    expect(methods).toEqual([]);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: testInfo.outputPath('verification-confirmation.png'),
    });
    await verify.click();
    await expect(page.getByRole('status')).toHaveText('Email verified');
    expect(methods).toEqual(['POST']);
  });
}

test('window transitions animate open, minimize, and close and respect reduced motion', async ({
  page,
}) => {
  const windows = [
    {
      _id: 'motion-window',
      type: 'Suhuf',
      typeId: { _id: 'motion', title: 'Suhuf notes' },
    },
  ];
  await mockAccount(page, {
    '/windows': windows,
    '/suhuf/motion': {
      _id: 'motion',
      title: 'Suhuf notes',
      config: {
        panels: [{ direction: 'left', active: true, fileType: 'none' }],
      },
    },
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/books': [],
    '/books/quran-structure': {},
    '/books/surahs': [],
    '/books/juz': [],
  });
  await page.route('http://localhost:4005/windows/motion-window', (route) => {
    expect(route.request().method()).toBe('DELETE');
    windows.pop();
    return route.fulfill({ json: {} });
  });
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    const transitions: string[] = [];
    Element.prototype.animate = function (keyframes, options) {
      if (
        !this.hasAttribute('data-window-frame') ||
        !Array.isArray(keyframes)
      ) {
        return animate.call(this, keyframes, options);
      }
      const last = keyframes.at(-1);
      const target = new DOMMatrix(last?.transform ?? 'none');
      const action =
        last?.opacity === 1 ? 'open' : target.d < 0.5 ? 'minimize' : 'close';
      const { dataset } = document.documentElement;
      transitions.push(action);
      dataset.windowTransitions = transitions.join(' ');

      if (action === 'minimize') {
        const frame = this.getBoundingClientRect();
        const tab = document
          .querySelector('[data-window-tab][data-active]')
          ?.getBoundingClientRect();
        dataset.windowLandsOnTab = String(
          Boolean(
            tab &&
            Math.abs(
              frame.x + frame.width / 2 + target.e - tab.x - tab.width / 2
            ) < 1 &&
            Math.abs(
              frame.y + frame.height / 2 + target.f - tab.y - tab.height / 2
            ) < 1
          )
        );
      }

      const animation = animate.call(this, keyframes, options);
      if (action !== 'open') {
        const outgoingPath = location.pathname;
        const cancel = animation.cancel.bind(animation);
        animation.cancel = () => {
          if (
            animation.playState === 'finished' &&
            location.pathname === outgoingPath
          ) {
            dataset.windowExitFlash = 'true';
          }
          cancel();
        };
      }
      if (action === 'minimize') {
        animation.pause();
        animation.currentTime = 220;
      }
      return animation;
    };
  });

  await page.goto('/suhuf/motion');
  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const suhuf = bar.getByRole('button', {
    name: 'Suhuf notes',
    exact: true,
  });
  await expect(suhuf).toBeVisible();
  const minimize = page.getByRole('button', { name: 'Minimize window' });
  const windowFrame = page.locator('[data-window-frame]');
  await minimize.click();
  await expect(page).toHaveURL('/dashboard');
  await expect(windowFrame).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await suhuf.click();
  await expect(page).toHaveURL('/suhuf/motion');
  await minimize.click();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-window-lands-on-tab', 'true');
  await expect(page).toHaveURL('/suhuf/motion');
  await reviewScreenshot(page, 'window-minimizing.png');
  await windowFrame.evaluate((frame) => {
    frame
      .getAnimations()
      .find((animation) => animation.playState === 'paused')
      ?.play();
  });
  await expect(page).toHaveURL('/dashboard');
  await expect(windowFrame).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await suhuf.click();
  await expect(page).toHaveURL('/suhuf/motion');
  await minimize.click();
  await expect(page).toHaveURL('/dashboard');
  // The tab persists across routes. Wait for the dashboard layout to render.
  await expect(windowFrame).toHaveCount(0);
  await expect(root).toHaveAttribute(
    'data-window-transitions',
    'open minimize'
  );

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await suhuf.click();
  await expect(page).toHaveURL('/suhuf/motion');
  await expect(root).toHaveAttribute(
    'data-window-transitions',
    'open minimize open'
  );
  await page.getByRole('button', { name: 'Close window' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes' }).click();
  await expect(page).toHaveURL('/dashboard');
  await expect(suhuf).toHaveCount(0);
  await expect(root).toHaveAttribute(
    'data-window-transitions',
    'open minimize open close'
  );
  await expect(root).not.toHaveAttribute('data-window-exit-flash', 'true');
});

test('window opens while its first reading is pending and restores its tab controls', async ({
  page,
}) => {
  const workspace = {
    _id: 'suhuf',
    title: 'Suhuf notes',
    config: {
      panels: [
        {
          activeTabId: 'book:sahih',
          tabs: [{ id: 'book:sahih', fileType: 'reading', source: 'sahih' }],
          active: true,
          direction: 'left',
          fileType: 'reading',
          source: 'sahih',
        },
      ],
    },
  };
  await mockAccount(page, {
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/windows': [
      {
        _id: 'suhuf-window',
        type: 'Suhuf',
        typeId: { _id: 'suhuf', title: 'Suhuf notes' },
      },
    ],
    '/books': [{ uuid: 'sahih', label: 'Translation' }],
    '/books/quran-structure': {},
    '/books/surahs': [{ _id: 'surah', name: 'Al-Fatihah' }],
    '/books/juz': [],
  });
  const workspaceResponse = Promise.withResolvers<void>();
  await page.route('http://localhost:4005/suhuf/suhuf', async (route) => {
    await workspaceResponse.promise;
    await route.fulfill({ json: workspace });
  });
  const readingText = 'All praise is for Allah, Lord of all worlds.';
  let releaseReading!: () => void;
  const pendingReading = new Promise<void>((resolve) => {
    releaseReading = resolve;
  });
  let readingRequests = 0;
  await page.route('http://localhost:4005/books/sahih?*', async (route) => {
    readingRequests += 1;
    await pendingReading;
    return route.fulfill({
      json: {
        data: [
          {
            _id: '1',
            uuid: 1,
            surahId: 'surah',
            ayahNumber: 1,
            content: { text: readingText },
          },
        ],
        hasNext: false,
      },
    });
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const backdrop = this.closest('[data-window-backdrop]');
      if (backdrop && this.hasAttribute('data-window-frame')) {
        document.documentElement.dataset.windowEntranceBackground =
          getComputedStyle(backdrop).backgroundColor;
      }
      return animate.call(this, keyframes, options);
    };
  });

  await page.goto('/dashboard');
  const backdrop = page.locator('[data-window-backdrop]');
  const outgoingColor = await backdrop.evaluate(
    (element) => getComputedStyle(element).backgroundColor
  );
  const root = page.locator('html');
  const open = page.getByRole('button', { name: 'Suhuf notes', exact: true });
  const tab = page.locator('[data-window-tab]').filter({ has: open });
  await open.click();
  try {
    await expect(page).toHaveURL('/suhuf/suhuf');
    await expect(tab).toHaveAttribute('data-window-pending', 'opening');
    await expect(tab.locator('[data-window-tab-loading]')).toBeVisible();
    await expect(open).toBeDisabled();
    await expect(
      tab.getByRole('button', { name: 'Rename window' })
    ).toBeDisabled();
    expect(readingRequests).toBe(0);

    workspaceResponse.resolve();
    await expect(page.locator('[data-window-frame]')).toBeVisible();
    await expect.poll(() => readingRequests).toBe(1);
    await expect(root).toHaveAttribute('data-window-entrance-background');
    await expect(tab.locator('[data-window-tab-loading]')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Close window' })
    ).toBeDisabled();
    await expect(page.getByText(readingText)).toHaveCount(0);
  } finally {
    workspaceResponse.resolve();
    releaseReading();
  }
  const reader = page.getByRole('region', { name: 'Book text' });
  await expect(reader).toBeVisible();
  await expect
    .poll(async () =>
      (await reader.locator('[data-reading-text]').allTextContents()).join(' ')
    )
    .toBe(readingText);
  await expect(backdrop).not.toHaveCSS('background-color', outgoingColor);
  await expect(tab.locator('[data-window-tab-loading]')).toHaveCount(0);
  await expect(open).toBeEnabled();
  expect(readingRequests).toBe(1);
});

for (const mode of ['light', 'dark'] as const) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date(date));
      await page.addInitScript((mode) => {
        localStorage.setItem('chakra-ui-color-mode', mode);
      }, mode);
      await page.emulateMedia({ colorScheme: mode });
    });

    test('Games opens from Features with a responsive catalog toolbar', async ({
      page,
    }, info) => {
      await mockAccount(page, {
        '/books': [],
        '/windows/sada': { open: false },
      });
      await page.goto('/features/apps');

      const features = page.getByRole('complementary', {
        name: 'Features navigation',
      });
      const gamesLink = features.getByRole('link', { name: 'Games' });
      await gamesLink.click();

      await expect(page).toHaveURL('/features/games');
      await expect(gamesLink).toHaveAttribute('aria-current', 'page');
      const games = page.getByRole('main');
      await expect(
        games.getByRole('heading', { name: 'Games', exact: true, level: 1 })
      ).toBeVisible();
      await expect(games.getByText('No games available yet.')).toBeVisible();
      // The bounds include the artwork only once the external SVG is resolved.
      await expect
        .poll(() =>
          games
            .locator('svg use')
            .evaluate((mark) => (mark as SVGUseElement).getBBox().width)
        )
        .toBeGreaterThan(60);
      const view = games.getByRole('group', { name: 'Game view' });
      await expect(view.getByRole('button')).toHaveCount(2);
      const compact = view.getByRole('button', { name: 'Compact tiles' });
      await compact.click();
      await expect(compact).toHaveAttribute('aria-pressed', 'true');

      const sort = games.getByRole('button', { name: 'Sort games' });
      await expect(sort).toHaveText('');
      await sort.press('ArrowDown');
      const sortMenu = page.getByRole('menu', { name: 'Sort games' });
      await expect(sortMenu.getByRole('menuitemradio')).toHaveText([
        'Default order',
        'Name A–Z',
        'Name Z–A',
      ]);
      await reviewScreenshot(page, `games-sort-${mode}.png`);
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await expect(sort).toBeFocused();
      await expect(sort).toHaveCSS('outline-style', 'solid');
      await sort.click();
      const descending = sortMenu.getByRole('menuitemradio', {
        name: 'Name Z–A',
      });
      await expect(descending).toHaveAttribute('aria-checked', 'true');
      await sortMenu
        .getByRole('menuitemradio', { name: 'Default order' })
        .click();
      await expect(sort).toBeFocused();
      await expect(sort).toHaveCSS('outline-style', 'none');

      const search = games.getByRole('textbox', { name: 'Search games' });
      const toolbar = games.getByRole('group', { name: 'Games controls' });
      if (info.project.name === 'desktop') {
        await expect(search).toBeVisible();
        // Use a narrow content pane while the desktop sidebar is still present.
        await page.setViewportSize({ width: 640, height: 850 });
        await page.getByRole('button', { name: 'Expand sidebar' }).click();
      }
      const searchButton = toolbar.getByRole('button', {
        name: 'Search games',
      });
      await expect(searchButton).toBeVisible();
      await expect(search).toHaveCount(0);
      for (const control of [searchButton, view, sort]) {
        const bounds = (await control.boundingBox())!;
        const row = (await toolbar.boundingBox())!;
        expect(bounds.y + bounds.height - row.y).toBeLessThanOrEqual(44);
      }
      await searchButton.click();
      await expect(search).toBeFocused();
      await expect(view).toHaveCount(0);
      await expect(sort).toHaveCount(0);
      expect((await search.boundingBox())!.width).toBeCloseTo(
        (await toolbar.boundingBox())!.width,
        0
      );
      await search.fill('alphabet');
      await expect(
        games.getByText('No games match your search.')
      ).toBeVisible();
      if (info.project.use.hasTouch)
        await toolbar.getByRole('button', { name: 'Close search' }).tap();
      else await search.press('Escape');
      await expect(searchButton).toBeFocused();
      await expect(games.getByText('No games available yet.')).toBeVisible();

      const ageFilters = toolbar.getByRole('group', {
        name: 'Filter games by age',
      });
      const ages = ageFilters.getByRole('button');
      await expect(ages).toHaveCount(5);
      const youngest = ageFilters.getByRole('button', { name: 'Ages 4–6' });
      const oldest = ageFilters.getByRole('button', { name: 'Adults' });
      const ageRail = ageFilters.locator('[data-scroll-fade]');
      await expect(ageRail).toHaveAttribute('data-scroll-fade', /left/);
      await expect(youngest).toHaveAttribute('aria-pressed', 'false');
      await youngest.click();
      await expect(youngest).toHaveAttribute('aria-pressed', 'true');
      await expect(
        games.getByText('No games available for ages 4–6 yet.')
      ).toBeVisible();
      const pinned = (await youngest.boundingBox())!;
      await ageRail.evaluate((rail) => {
        rail.scrollLeft = -rail.scrollWidth;
      });
      await expect(ageRail).toHaveAttribute('data-scroll-fade', /right/);
      expect(await youngest.boundingBox()).toEqual(pinned);
      await oldest.click();
      await expect(oldest).toHaveAttribute('aria-pressed', 'true');
      await expect(youngest).toHaveAttribute('aria-pressed', 'false');
      await expect(
        games.getByText('No games available for adults yet.')
      ).toBeVisible();
      await reviewScreenshot(page, `games-age-filter-${mode}.png`);
      await oldest.click();
      await expect(oldest).toBeFocused();
      await expect(
        ageFilters.getByRole('button', { pressed: true })
      ).toHaveCount(0);
      await expect(games.getByText('No games available yet.')).toBeVisible();
      await reviewScreenshot(page, `games-${mode}.png`);
    });

    test('Apps dashboard searches, switches views, and saves the account layout', async ({
      page,
    }, testInfo) => {
      const user = {
        _id: 'reader',
        firstname: 'Study',
        lastname: 'Reader',
        email: 'reader@example.test',
        roles: ['user'],
        appsDashboard: undefined as { view: string; sort: string } | undefined,
      };
      await mockAccount(page, {
        '/user': user,
        '/windows/sada': { open: false },
        '/books': [],
      });
      let failSave = false;
      let saveRequests = 0;
      await page.route('http://localhost:4005/user/apps-dashboard', (route) => {
        saveRequests++;
        if (failSave) {
          failSave = false;
          return route.fulfill({
            status: 500,
            json: { message: 'Save failed' },
          });
        }
        user.appsDashboard = {
          view: 'large',
          sort: 'default',
          ...user.appsDashboard,
          ...route.request().postDataJSON(),
        };
        return route.fulfill({ json: user.appsDashboard });
      });
      await page.goto('/library/books');
      await page.getByRole('button', { name: 'Features', exact: true }).click();
      const menu = page.getByRole('menu', { name: 'Features' });
      await expect(menu.getByRole('menuitem')).toHaveText([
        'Family Tree',
        'Apps',
        'Games',
      ]);
      await menu.getByRole('menuitem', { name: 'Apps' }).click();
      await expect(page).toHaveURL('/features/apps');
      const apps = page.getByRole('region', { name: 'Available apps' });
      const suhuf = apps.getByRole('button', { name: 'Open Suhuf' });
      const sada = apps.getByRole('button', { name: 'Open Sada' });
      await expect(
        page.getByRole('group', { name: 'App view' }).getByRole('button')
      ).toHaveCount(2);
      await expect(suhuf).toBeVisible();
      await expect(sada).toBeVisible();
      await expect(apps).toHaveAttribute('data-apps-view', 'large');
      await page.getByRole('button', { name: 'Large tiles' }).click();
      await expect(suhuf).toContainText('Documents and citations');
      await expect(sada).toContainText('Personal playlists');
      if (testInfo.project.name === 'desktop') {
        const dividerY = (tile: Locator, feature: string) =>
          tile
            .getByText(feature, { exact: true })
            .evaluate(
              (label) =>
                label.parentElement!.parentElement!.getBoundingClientRect().top
            );
        // The two descriptions wrap differently at this width.
        await page.setViewportSize({ width: 1376, height: 900 });
        expect(
          Math.abs(
            (await suhuf.boundingBox())!.height -
              (await sada.boundingBox())!.height
          )
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(
            (await dividerY(suhuf, 'Quran, translation and tafsir')) -
              (await dividerY(sada, 'Browse reciters and surahs'))
          )
        ).toBeLessThanOrEqual(1);
      }
      expect(
        await suhuf.evaluate(
          (element) =>
            getComputedStyle(element.firstElementChild!).backgroundImage
        )
      ).toContain('gradient');
      expect(
        await sada.evaluate(
          (element) =>
            getComputedStyle(element.firstElementChild!).backgroundImage
        )
      ).toContain('gradient');
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1
        )
      ).toBe(true);
      await testInfo.attach('apps-dashboard-large', {
        body: await page.screenshot({
          path: testInfo.outputPath('apps-dashboard-large.png'),
        }),
        contentType: 'image/png',
      });
      const search = page.getByRole('textbox', { name: 'Search apps' });
      const controls = page.getByRole('group', { name: 'Apps controls' });
      const originalViewport = page.viewportSize()!;
      await page.setViewportSize({ ...originalViewport, height: 260 });
      const features = page.getByRole('region', { name: 'Features content' });
      await features.evaluate((element) => {
        element.scrollTop = 160;
      });
      await expect
        .poll(async () => {
          const bounds = await controls.boundingBox();
          const viewport = await features.boundingBox();
          const inset = await features.evaluate((element) =>
            Number.parseFloat(getComputedStyle(element).paddingTop)
          );
          return Math.abs(bounds!.y - viewport!.y - inset);
        })
        .toBeLessThan(1);
      await page.setViewportSize(originalViewport);
      const searchButton = controls.getByRole('button', {
        name: 'Search apps',
      });
      if (testInfo.project.use.hasTouch) await searchButton.tap();
      await search.fill('  PLAYLISTS  ');
      await expect(sada).toBeVisible();
      await expect(suhuf).toHaveCount(0);
      await search.fill('nothing matches');
      await expect(page.getByText('No apps match your search.')).toBeVisible();
      await page
        .getByRole('button', { name: 'Show all apps', exact: true })
        .click();
      await expect(apps.getByRole('button')).toHaveCount(2);
      if (testInfo.project.use.hasTouch)
        await controls.getByRole('button', { name: 'Close search' }).tap();
      await page.getByRole('button', { name: 'Compact tiles' }).click();
      await expect(apps).toHaveAttribute('data-apps-view', 'compact');
      await expect.poll(() => user.appsDashboard?.view).toBe('compact');
      await expect(apps.getByRole('button')).toHaveCount(2);
      expect(
        await apps.evaluate(
          (element) => element.scrollWidth <= element.clientWidth + 1
        )
      ).toBe(true);
      const sort = page.getByRole('button', { name: 'Sort apps' });
      await sort.click();
      await page.getByRole('menuitemradio', { name: 'Name A–Z' }).click();
      await expect
        .poll(() => user.appsDashboard)
        .toEqual({ view: 'compact', sort: 'name-asc' });
      await expect(apps.getByRole('button').first()).toHaveAttribute(
        'aria-label',
        'Open Sada'
      );
      await page.reload();
      await expect(apps).toHaveAttribute('data-apps-view', 'compact');
      expect(
        await apps.evaluate(
          (element) => element.scrollWidth <= element.clientWidth + 1
        )
      ).toBe(true);
      await sort.click();
      await expect(
        page.getByRole('menuitemradio', { name: 'Name A–Z' })
      ).toHaveAttribute('aria-checked', 'true');
      await page.keyboard.press('Escape');
      await expect(apps.getByRole('button').first()).toHaveAttribute(
        'aria-label',
        'Open Sada'
      );
      failSave = true;
      await page.getByRole('button', { name: 'Large tiles' }).click();
      await expect(
        page.getByText('Could not save the Apps view. Try again.')
      ).toBeVisible();
      await expect(apps).toHaveAttribute('data-apps-view', 'compact');
      await expect(apps.getByRole('button')).toHaveCount(2);
      expect(saveRequests).toBe(3);
    });

    test('Features sidebar stays fixed while Apps content scrolls', async ({
      page,
    }, info) => {
      await page.setViewportSize({
        width: info.project.name === 'desktop' ? 1440 : 390,
        height: 450,
      });
      await mockAccount(page, {
        '/user': {
          _id: 'reader',
          firstname: 'Study',
          lastname: 'Reader',
          roles: ['user'],
          appsDashboard: { view: 'large', sort: 'default' },
        },
        '/windows': [
          {
            _id: 'window',
            type: 'Suhuf',
            typeId: { _id: 'study', title: 'Study' },
          },
        ],
        '/windows/sada': { open: false },
      });
      await page.goto('/features/apps');
      const sidebar = page.getByRole('complementary', {
        name: 'Features navigation',
      });
      const pane = page.getByRole('region', { name: 'Features content' });
      const tabs = page.getByRole('navigation', { name: 'Open windows' });
      await expect(sidebar.getByText('Apps', { exact: true })).toBeInViewport();
      await expect(tabs).toBeVisible();
      const initial = (await sidebar.boundingBox())!;
      const header = (await page.getByRole('banner').boundingBox())!;
      const tabBar = (await tabs.boundingBox())!;
      const content = (await pane.boundingBox())!;
      expect(initial.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
      expect(content.y + content.height).toBeLessThanOrEqual(tabBar.y + 1);
      await pane.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      await expect
        .poll(() => pane.evaluate((element) => element.scrollTop))
        .toBeGreaterThan(0);
      await expect(
        page.getByRole('button', { name: 'Open Sada' })
      ).toBeInViewport();
      expect(await sidebar.boundingBox()).toEqual(initial);
      expect(await page.getByRole('banner').boundingBox()).toEqual(header);
      expect(await tabs.boundingBox()).toEqual(tabBar);
      await pane.evaluate((element) => {
        for (
          let ancestor = element.parentElement;
          ancestor;
          ancestor = ancestor.parentElement
        )
          ancestor.scrollTop = ancestor.scrollHeight;
      });
      expect(await sidebar.boundingBox()).toEqual(initial);
      await expect(sidebar.getByText('Apps', { exact: true })).toBeInViewport();
    });

    test('sign-in and API error', async ({ page }) => {
      await page.route('http://localhost:4005/auth/login', (route) =>
        route.fulfill({ status: 401, json: { message: 'Invalid credentials' } })
      );
      await page.goto('/login');
      const signIn = page.getByRole('button', { name: 'Sign in' });
      await expect(signIn).toBeDisabled();
      await screenshot(page, `login-${mode}.png`);
      await page.getByPlaceholder('Email address').fill('reader@example.test');
      await page.getByPlaceholder('Password').fill('TestPassword123');
      await signIn.click();
      const message = page.getByText('Invalid email or password');
      const close = page.getByRole('button', { name: 'Dismiss alert' });
      await expectRoomForCloseButton(message, close);
      await screenshot(page, `login-error-${mode}.png`);
      await close.click();
      await expect(message).toBeHidden();
    });

    test('sign-in service errors show a retry message', async ({ page }) => {
      await page.route('http://localhost:4005/auth/login', (route) =>
        route.fulfill({ status: 503, json: { message: 'Service unavailable' } })
      );
      await page.goto('/login');
      await page.getByPlaceholder('Email address').fill('reader@example.test');
      await page.getByPlaceholder('Password').fill('TestPassword123');
      await page.getByRole('button', { name: 'Sign in' }).click();
      await expect(
        page.getByText('Could not sign in. Please try again.')
      ).toBeVisible();
      await expect(page.getByText('Invalid email or password')).toBeHidden();
    });

    test('password reset alerts wrap long error messages', async ({
      page,
    }, testInfo) => {
      const message = `Please try another password. ${'password'.repeat(18)}`;
      await page.route('http://localhost:4005/auth/password/reset', (route) =>
        route.fulfill({ status: 400, json: { message } })
      );
      await page.goto(
        `/password/reset?code=${'a'.repeat(64)}&exp=${Date.parse(date) + 60000}`
      );
      await expect(page.getByText('Invalid Link')).toBeHidden();
      await page
        .getByPlaceholder('New Password', { exact: true })
        .fill('TestPassword123');
      await page
        .getByPlaceholder('Confirm new password')
        .fill('TestPassword123');
      await page.getByRole('button', { name: 'Reset Password' }).click();

      const error = page.getByText(message, { exact: true });
      const close = page.getByRole('button', { name: 'Dismiss alert' });
      await expectRoomForCloseButton(error, close);
      await page.screenshot({ path: testInfo.outputPath('reset-alert.png') });
      await close.click();
      await expect(error).toBeHidden();
    });

    test('register', async ({ page }) => {
      await mockNunitoSans(page);
      await page.goto('/register');
      await expect(page.getByPlaceholder('Email address')).toBeVisible();
      await expect(
        page.getByText(/including content you haven’t shared/)
      ).toBeVisible();
      await expect(
        page.getByRole('link', { name: 'Privacy Policy' })
      ).toHaveAttribute('href', '/privacy-policy');
      await screenshot(page, `register-${mode}.png`);
      const gender = page.getByRole('radio', { name: 'Male', exact: true });
      await page.getByText('Male', { exact: true }).click();
      await expect(gender).toBeChecked();
      const indicator = page.locator(
        '[data-radio-card-indicator][data-checked]'
      );
      const brand = mode === 'dark' ? 'rgb(68, 215, 204)' : 'rgb(39, 166, 159)';
      await expect(indicator).toHaveCSS('background-color', brand);
      await expect(indicator).toHaveCSS('border-top-color', brand);
      await gender.press('ArrowRight');
      await expect(
        page.getByRole('radio', { name: 'Female', exact: true })
      ).toBeChecked();
      await page
        .getByRole('radiogroup', { name: 'Gender' })
        .getByText('Custom', { exact: true })
        .click();
      await expect(
        page.getByRole('radio', { name: 'Custom', exact: true })
      ).toBeChecked();
      await expect(
        page.getByRole('button', { name: 'Sign Up' })
      ).toBeDisabled();
      await expect(page.getByText('A reminder from the Qur’an')).toBeVisible();
      await expect(
        page.getByRole('link', { name: 'An-Najm 53:45' })
      ).toHaveAttribute(
        'href',
        'https://quran.com/an-najm/45/translations/en-sahih-international'
      );
      await expect(
        page.getByRole('link', { name: 'An-Nisa 4:119' })
      ).toHaveAttribute(
        'href',
        'https://quran.com/an-nisa/119?translations=20'
      );
      await page.mouse.move(0, 0);
      await screenshot(page, `register-gender-reminder-${mode}.png`);
      await page.getByText('Male', { exact: true }).click();
      await expect(page.getByText('A reminder from the Qur’an')).toBeHidden();
    });

    test('toast notifications fit short messages and wrap long messages', async ({
      page,
    }) => {
      const longMessage = 'Could not delete the window. '.repeat(12).trim();
      await mockAccount(page, {
        '/windows': [
          {
            _id: 'window',
            type: 'Suhuf',
            typeId: { _id: 'suhuf', title: 'Test window' },
          },
        ],
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/books': [],
      });
      let deleted = false;
      await page.route('http://localhost:4005/windows/window', (route) =>
        deleted
          ? route.fulfill({ json: { message: 'Window deleted' } })
          : route.fulfill({ status: 500, json: { message: longMessage } })
      );
      await page.goto('/library/books');

      const deleteButton = page.getByRole('button', { name: 'Delete window' });
      await deleteButton.click();
      await page.getByRole('button', { name: 'Yes', exact: true }).click();

      const error = page.getByRole('status', {
        name: longMessage,
        exact: true,
      });
      await expect(error).toContainText(longMessage);
      await expect(error).toBeInViewport({ ratio: 1 });
      const errorBox = (await error.boundingBox())!;
      expect(errorBox.width).toBeLessThanOrEqual(448);
      const errorClose = error.getByRole('button', {
        name: 'Close',
        exact: true,
      });
      await expectRoomForCloseButton(error.getByText(longMessage), errorClose);
      await errorClose.click();

      deleted = true;
      await deleteButton.click();
      await page.getByRole('button', { name: 'Yes', exact: true }).click();
      const success = page.getByRole('status', {
        name: 'Window deleted',
        exact: true,
      });
      await expect(success).toBeInViewport({ ratio: 1 });
      const successBox = (await success.boundingBox())!;
      expect(successBox.width).toBeLessThan(240);
      expect(successBox.height).toBeLessThan(errorBox.height);
      await expect(success).toHaveCSS('pointer-events', 'none');
      const successClose = success.getByRole('button', {
        name: 'Close',
        exact: true,
      });
      await expectRoomForCloseButton(
        success.getByText('Window deleted'),
        successClose
      );
      await successClose.click();
      await expect(success).toBeHidden();
    });

    test('retry toast keeps its close button beside the message', async ({
      page,
    }, testInfo) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/books': [],
      });
      let attempts = 0;
      const retryResponse = Promise.withResolvers<void>();
      await page.route('http://localhost:4005/suhuf', async (route) => {
        attempts++;
        if (attempts === 2) await retryResponse.promise;
        return route.fulfill({ status: 500, json: { message: 'Unavailable' } });
      });
      await page.goto('/library/books');
      await page.getByRole('button', { name: 'Features', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Apps' }).click();
      await page
        .getByRole('button', { name: 'Open Suhuf', exact: true })
        .click();

      const retryToast = page
        .locator('[data-scope="toast"][data-part="root"]')
        .filter({ hasText: 'Failed to create suhuf' });
      const message = retryToast.getByText('Failed to create suhuf');
      const close = retryToast.getByRole('button', {
        name: 'Close retry notification',
      });
      await expect(retryToast).toHaveCSS('opacity', '1');
      await expectRoomForCloseButton(message, close);
      await page.screenshot({ path: testInfo.outputPath('retry-toast.png') });
      try {
        await retryToast
          .getByRole('button', { name: 'Retry', exact: true })
          .click();
        await expect.poll(() => attempts).toBe(2);
        await expect(message).toBeHidden();
      } finally {
        retryResponse.resolve();
      }

      // Playwright can consider the toast visible before its entrance transition.
      await expect(retryToast).toHaveCSS('opacity', '1');
      await close.click();
      await expect(message).toBeHidden();
    });

    test('window tabs keep their actions visible while renaming', async ({
      page,
      hasTouch,
    }) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/books': [],
      });
      let title = 'Test window';
      await page.route('http://localhost:4005/windows', (route) =>
        route.fulfill({
          json: [
            { _id: 'window', type: 'Suhuf', typeId: { _id: 'suhuf', title } },
          ],
        })
      );
      await page.route('http://localhost:4005/suhuf/suhuf/rename', (route) => {
        title = route.request().postDataJSON().title;
        return route.fulfill({ json: { title } });
      });
      await page.goto('/library/books');

      await expect(
        page.getByRole('navigation', { name: 'Open windows' })
      ).toHaveCSS('height', '44px');
      await expect(
        page.getByRole('navigation', { name: 'Open windows' })
      ).toHaveCSS('border-top-width', '0px');
      const rename = page.getByRole('button', { name: 'Rename window' });
      const remove = page.getByRole('button', { name: 'Delete window' });
      const open = page.getByRole('button', {
        name: 'Test window',
        exact: true,
      });
      await expect(open.locator('[data-window-tab-icon] > span')).toHaveCSS(
        'mask-image',
        suhufMark
      );
      for (const action of [open, rename, remove]) {
        await expect(action).toHaveCSS('cursor', 'pointer');
        await expect(action).toBeInViewport({ ratio: 1 });
        await expect(action).toHaveCSS('padding-block-start', '0px');
        await expect(action).toHaveCSS('padding-block-end', '0px');
      }
      await rename.click();

      const input = page.getByRole('textbox', { name: 'Window title' });
      const confirm = page.getByRole('button', { name: 'Confirm rename' });
      const cancel = page.getByRole('button', { name: 'Cancel rename' });
      await expect(input).toBeFocused();
      await expect(input).toBeInViewport({ ratio: 1 });
      for (const action of [confirm, cancel]) {
        await expect(action).toHaveCSS('cursor', 'pointer');
        await expect(action).toHaveCSS('height', '32px');
        await expect(action).toHaveCSS('width', hasTouch ? '36px' : '32px');
        await expect(action).toHaveCSS('padding-block-start', '0px');
        await expect(action).toHaveCSS('padding-block-end', '0px');
      }

      await input.fill('Renamed window');
      await confirm.click();
      const renamed = page.getByRole('button', {
        name: 'Renamed window',
        exact: true,
      });
      await expect(renamed).toBeVisible();
      await rename.click();
      await input.fill('Discard changes');
      await cancel.click();
      await expect(renamed).toBeVisible();
    });

    test('Suhuf tabs use the foreground palette and preserve their mark', async ({
      page,
      hasTouch,
    }) => {
      const windows = [
        {
          _id: 'suhuf-window',
          type: 'Suhuf',
          typeId: { _id: 'suhuf', title: 'Suhuf notes' },
        },
        {
          _id: 'another-suhuf-window',
          type: 'Suhuf',
          typeId: { _id: 'another-suhuf', title: 'Study notes' },
        },
      ];
      await mockAccount(page, {
        '/windows': windows,
        '/suhuf/another-suhuf': {
          _id: 'another-suhuf',
          title: 'Study notes',
          config: {
            panels: [{ direction: 'left', active: true, fileType: 'none' }],
          },
        },
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/books': [],
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
      });
      await page.route(
        'http://localhost:4005/windows/another-suhuf-window',
        (route) => {
          expect(route.request().method()).toBe('DELETE');
          windows.pop();
          return route.fulfill({ json: {} });
        }
      );
      const suhufResponse = Promise.withResolvers<void>();
      await page.route('http://localhost:4005/suhuf/suhuf', async (route) => {
        await suhufResponse.promise;
        return route.fulfill({
          json: {
            _id: 'suhuf',
            title: 'Suhuf notes',
            config: {
              layout: { isSplit: false },
              panels: [{ direction: 'left', active: true, fileType: 'none' }],
            },
          },
        });
      });

      await page.goto('/library/books');
      const bar = page.getByRole('navigation', { name: 'Open windows' });
      const suhuf = bar.getByRole('button', {
        name: 'Suhuf notes',
        exact: true,
      });
      const suhufTab = bar.locator('[data-window-tab]').filter({
        has: page.getByRole('button', { name: 'Suhuf notes', exact: true }),
      });
      const activeTab = bar.locator('[data-window-tab][data-active]');
      const suhufLogo = suhuf.locator(
        '[data-window-tab-icon] > span:not([data-window-tab-loading])'
      );
      await expect(suhufLogo).toHaveCSS('mask-image', suhufMark);
      await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      const regularTabColor = await suhufTab.evaluate(
        (element) => getComputedStyle(element).backgroundColor
      );

      const study = bar.getByRole('button', {
        name: 'Study notes',
        exact: true,
      });
      await study.click();
      await expect(page).toHaveURL('/suhuf/another-suhuf');
      await expect(study).toHaveAttribute('aria-current', 'page');
      await expect(study).toBeEnabled();
      await expect(suhufLogo).toHaveCSS('filter', 'none');
      await expect(suhufTab.locator('[data-window-tab-icon]')).toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0)'
      );

      await suhuf.click();
      try {
        await expect(page).toHaveURL('/suhuf/suhuf');
        await expect(suhuf).toHaveAttribute('aria-current', 'page');
        await expect(study).not.toHaveAttribute('aria-current', 'page');
        await expect(suhuf).toBeDisabled();
        await expect(
          suhufTab.locator('[data-window-tab-loading]')
        ).toBeVisible();
      } finally {
        suhufResponse.resolve();
      }
      await expect(suhuf).toBeEnabled();
      await expect(suhufLogo).toHaveCSS('mask-image', suhufMark);
      await expect(suhuf).toHaveAttribute('aria-current', 'page');
      await expect(activeTab).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
      await expect(activeTab).toHaveCSS('border-top-width', '2px');
      await expect(activeTab).toHaveCSS(
        'border-top-color',
        'rgb(39, 166, 159)'
      );
      const neutralBorder =
        mode === 'dark' ? 'rgb(63, 63, 63)' : 'rgb(214, 214, 214)';
      await expect(activeTab).toHaveCSS('border-bottom-width', '1px');
      await expect(activeTab).toHaveCSS('border-bottom-color', neutralBorder);
      await expect(activeTab).toHaveCSS('border-left-color', neutralBorder);
      await expect(
        bar.locator('[data-window-tab]:not([data-active])').first()
      ).toHaveCSS('border-left-color', neutralBorder);
      await page.mouse.move(0, 0);
      await expect(bar).toHaveScreenshot(`window-tabs-suhuf-${mode}.png`);

      const suhufSearch = page
        .getByRole('banner')
        .getByPlaceholder('Search Muminbook');
      const searchBackground =
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)';
      await expect(suhufSearch).toHaveCSS('background-color', searchBackground);
      await expect(suhufSearch).toHaveCSS('border-top-color', neutralBorder);
      await expect(page.locator('.suhuf-scrollbar').first()).toHaveCSS(
        '--suhuf-scrollbar-thumb',
        mode === 'dark' ? '#747980' : '#7e838a'
      );
      if (hasTouch) {
        await page.getByRole('button', { name: 'Open search' }).tap();
      } else {
        await suhufSearch.focus();
      }
      const searchFocusColor = 'rgb(39, 166, 159)';
      await expect(suhufSearch).toHaveCSS('border-top-color', searchFocusColor);
      await suhufSearch.press('Escape');
      await suhufTab.getByRole('button', { name: 'Rename window' }).click();
      const suhufRename = activeTab.getByRole('textbox', {
        name: 'Window title',
      });
      await expect(suhufRename).toHaveCSS('background-color', searchBackground);
      await expect(suhufRename).toHaveCSS('border-top-color', searchFocusColor);
      await page.mouse.move(0, 0);
      await expect(bar).toHaveScreenshot(`suhuf-rename-${mode}.png`, {
        caret: 'hide',
      });
      await suhufRename.press('Escape');

      const windowHeader = page.getByRole('banner');
      const viewport = page.viewportSize()!;
      const compactMenu = windowHeader.getByRole('button', {
        name: 'Window navigation',
      });
      if (!hasTouch) {
        const featuresTrigger = windowHeader.getByRole('button', {
          name: 'Features',
        });
        await featuresTrigger.click();
        const features = page.getByRole('menu', { name: 'Features' });
        await expect(features.getByRole('menuitem')).toHaveText([
          'Family Tree',
          'Apps',
          'Games',
        ]);
        await expect(features.locator('svg, img')).toHaveCount(0);
        await page.keyboard.press('Escape');
        expect((await suhufSearch.boundingBox())?.width).toBeGreaterThanOrEqual(
          150
        );
        await page.setViewportSize({ width: 620, height: viewport.height });
      }
      await expect(compactMenu).toBeVisible();
      await expect(windowHeader.getByText('Ctrl + k')).toBeHidden();
      await expect(suhufSearch).toBeHidden();
      await expect(
        windowHeader.getByRole('button', { name: 'Open search' })
      ).toBeVisible();
      await compactMenu.click();
      const compactPopup = page.getByRole('menu', {
        name: 'Window navigation',
      });
      await expect(compactPopup).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
      );
      const dashboard = compactPopup.getByRole('menuitem', {
        name: 'Dashboard',
      });
      await expect(dashboard).toBeVisible();
      await expect(dashboard).toHaveCSS('height', '32px');
      await expect(dashboard).toHaveCSS('cursor', 'pointer');
      const dashboardLabel = (await dashboard
        .getByText('Dashboard')
        .boundingBox())!;
      for (const label of ['Features', 'Notifications', 'Me']) {
        const row = compactPopup.getByRole('menuitem', { name: label });
        await expect(row).toHaveCSS('cursor', 'pointer');
        await expect(row).toHaveCSS('height', '32px');
        const rowBounds = (await row.boundingBox())!;
        const labelBounds = (await row
          .getByText(label, { exact: true })
          .boundingBox())!;
        const iconBounds = (await row.locator('svg').boundingBox())!;
        expect(labelBounds.x).toBeCloseTo(dashboardLabel.x, 0);
        expect(
          rowBounds.x + rowBounds.width - iconBounds.x - iconBounds.width
        ).toBeCloseTo(3, 0);
      }
      if (hasTouch) {
        await expect(compactPopup).toHaveScreenshot(
          `window-navigation-${mode}.png`
        );
      }
      const selectSubmenu = async (name: string) => {
        const row = compactPopup.getByRole('menuitem', { name });
        if (hasTouch) await row.tap();
        else await row.click();
      };
      await selectSubmenu('Features');
      const familyTree = page.getByRole('menuitem', { name: 'Family Tree' });
      await expect(familyTree).toBeVisible();
      await expect(
        page.getByRole('menu', { name: 'Features' }).getByRole('menuitem')
      ).toHaveText(['Family Tree', 'Apps', 'Games']);
      await expect(
        page.getByRole('menu', { name: 'Features' }).locator('svg, img')
      ).toHaveCount(0);
      await selectSubmenu('Notifications');
      const notification = page.getByRole('menuitem', {
        name: 'Notification 1',
      });
      await expect(familyTree).toBeHidden();
      await expect(notification).toBeVisible();
      await selectSubmenu('Features');
      await expect(notification).toBeHidden();
      await expect(familyTree).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(familyTree).toBeHidden();
      await page.keyboard.press('Escape');
      if (!hasTouch) {
        await page.setViewportSize(viewport);
        await expect(
          windowHeader.getByRole('button', { name: 'Features' })
        ).toBeVisible();
      }

      await page.getByRole('button', { name: 'Minimize window' }).click();
      await expect(page).toHaveURL('/library/books');
      await expect(study).toBeVisible();
      await expect(study).not.toHaveAttribute('aria-current', 'page');
      await study.click();
      await expect(page).toHaveURL('/suhuf/another-suhuf');
      await expect(study).toHaveAttribute('aria-current', 'page');
      await page.getByRole('button', { name: 'Minimize window' }).click();
      await expect(page).toHaveURL('/library/books');
      await expect(suhufTab).toHaveCSS('background-color', regularTabColor);
      await expect(bar).toHaveScreenshot(`window-tabs-page-${mode}.png`);
      await study.click();
      await page
        .getByRole('banner')
        .getByRole('button', { name: 'Close window' })
        .click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Yes' })
        .click();
      await expect(page).toHaveURL('/library/books');
      await expect(study).toHaveCount(0);
      await expect(suhuf).toBeVisible();
    });

    test('password visibility buttons have space beside long values', async ({
      page,
    }) => {
      const value = 'LongPassword123'.repeat(6);
      const forms = [
        { path: '/login', fields: ['Password'] },
        { path: '/register', fields: ['New password', 'Confirm password'] },
        {
          path: `/password/reset?code=test&exp=${Date.parse(date) + 60_000}`,
          fields: ['New Password'],
        },
      ];

      for (const { path, fields } of forms) {
        await page.goto(path);
        for (const placeholder of fields) {
          const input = page.getByPlaceholder(placeholder, { exact: true });
          await input.fill(value);
          const group = input.locator('..');
          const show = group.getByRole('button', { name: 'Show password' });
          await expect(input).toHaveCSS('padding-inline-end', '40px');
          await expect(show).toHaveCSS('width', '40px');
          await show.press('Space');
          await expect(input).toHaveAttribute('type', 'text');
          await group.getByRole('button', { name: 'Hide password' }).click();
          await expect(input).toHaveAttribute('type', 'password');
          await expect(input).toHaveValue(value);
        }
      }
    });

    test('Android quick access fits three equal tiles above the Qibla shortcut', async ({
      page,
    }, testInfo) => {
      await page.addInitScript((mode) => {
        Object.assign(window, { CapacitorCustomPlatform: { name: 'android' } });
        localStorage.setItem('muminbook-appearance', mode);
      }, mode);
      await page.route('https://fonts.googleapis.com/**', (route) =>
        route.abort()
      );
      await page.route('**/backend-hosting.json', (route) =>
        route.fulfill({ json: { wakeUpEnabled: false } })
      );
      if (testInfo.project.name === 'mobile')
        await page.setViewportSize({ width: 320, height: 720 });
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      const quickAccess = page.getByRole('navigation', {
        name: 'Available offline',
      });
      const adhan = quickAccess.getByRole('link', { name: 'Adhan time' });
      const sada = quickAccess.getByRole('link', { name: 'Sada downloads' });
      const suhuf = quickAccess.getByRole('link', {
        name: 'Offline Suhuf',
      });
      const qibla = quickAccess.getByRole('button', { name: 'Qibla compass' });
      const checkIcons = async () => {
        await expect(quickAccess).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await expect(quickAccess).toHaveCSS('border-top-width', '0px');
        await expect(
          page.getByRole('img', { name: 'Muminbook Logo' })
        ).toBeVisible();
        const icon = (tile: Locator) =>
          tile.locator(':scope > [aria-hidden="true"]');
        for (const tile of [suhuf, sada, adhan, qibla]) {
          await expect(tile).toHaveText('');
          await expect(tile).toHaveCSS('height', '84px');
          await expect(tile).toHaveCSS('background-image', /linear-gradient/);
          await expect(icon(tile)).toHaveCSS('width', '40px');
          await expect(icon(tile)).toHaveCSS('height', '40px');
          const bounds = (await tile.boundingBox())!;
          expect(bounds.width).toBeGreaterThan(70);
          const mark = (await icon(tile).boundingBox())!;
          expect(mark.x).toBeGreaterThan(bounds.x);
          expect(mark.x + mark.width).toBeLessThan(bounds.x + bounds.width);
          expect(mark.y + mark.height).toBeLessThan(bounds.y + bounds.height);
        }
        const first = (await suhuf.boundingBox())!;
        const second = (await sada.boundingBox())!;
        const third = (await adhan.boundingBox())!;
        const fourth = (await qibla.boundingBox())!;
        for (const tile of [second, third, fourth]) {
          expect(Math.abs(first.width - tile.width)).toBeLessThan(1);
          expect(first.height).toBe(tile.height);
        }
        expect(first.y).toBe(second.y);
        expect(first.y).toBe(third.y);
        expect(first.x + first.width).toBeLessThan(second.x);
        expect(second.x + second.width).toBeLessThan(third.x);
        expect(fourth.y).toBeGreaterThan(first.y + first.height);
        expect(Math.abs(fourth.x - second.x)).toBeLessThan(1);
        if (mode === 'dark')
          await expect(icon(qibla)).toHaveCSS(
            'color',
            'rgba(255, 255, 255, 0.92)'
          );
        await expect(icon(suhuf)).toHaveCSS(
          'color',
          await icon(adhan).evaluate(
            (element) => getComputedStyle(element).color
          )
        );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth)
        ).toBeLessThanOrEqual(page.viewportSize()!.width);
      };
      await checkIcons();
      const signIn = page.getByRole('region', { name: 'Sign in' });
      await expect(signIn).toHaveCSS('width', '280px');
      await expect(signIn.getByRole('navigation')).toHaveCount(0);
      const signInBox = (await signIn.boundingBox())!;
      const shortcutsBox = (await quickAccess.boundingBox())!;
      expect(shortcutsBox.y).toBeGreaterThan(signInBox.y + signInBox.height);
      expect(shortcutsBox.width).toBe(signInBox.width);
      expect(shortcutsBox.x).toBe(signInBox.x);
      expect(
        Math.abs(
          signInBox.x + signInBox.width / 2 - page.viewportSize()!.width / 2
        )
      ).toBeLessThan(1);
      await expect(sada).toHaveAttribute('href', '/sada/downloads');
      await expect(adhan).toHaveAttribute('href', '/prayers');
      const loginPath = testInfo.outputPath(
        `android-login-quick-access-${mode}.png`
      );
      await page.screenshot({ path: loginPath });
      await testInfo.attach('Android sign-in quick access', {
        path: loginPath,
        contentType: 'image/png',
      });

      await page.route('http://localhost:4005/user', (route) =>
        route.fulfill({ status: 503, json: {} })
      );
      await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
      await expect(
        page.getByRole('heading', { name: 'Can’t connect right now' })
      ).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Try again' })
      ).toBeVisible();
      await checkIcons();
      await page.screenshot({
        path: testInfo.outputPath(`android-fallback-${mode}.png`),
      });

      await page.goto('/privacy-policy', { waitUntil: 'domcontentloaded' });
      await expect(
        page.locator('header').getByRole('img', { name: 'Muminbook Logo' })
      ).toBeVisible();
    });

    test('Explorer creates and renames native Documents without extensions', async ({
      page,
    }) => {
      const items: {
        _id: string;
        name: string;
        type: string;
        path: string;
        fileFormat: string;
      }[] = [];
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources/is-my-files-empty': false,
      });
      await page.route(
        /^http:\/\/localhost:4005\/resources(?:\?.*)?$/,
        async (route) => {
          if (route.request().method() === 'POST') {
            const data = route.request().postDataJSON();
            expect(data).toEqual({
              name: 'Reflection',
              type: 'file',
              fileFormat: 'document',
              path: 'my-files',
            });
            const created = { _id: 'reflection', ...data };
            items.push(created);
            return route.fulfill({ status: 201, json: created });
          }
          return route.fulfill({ json: items });
        }
      );
      await page.route(
        'http://localhost:4005/resources/reflection/rename',
        (route) => {
          items[0].name = route.request().postDataJSON().name;
          return route.fulfill({ json: { message: 'Renamed successfully' } });
        }
      );
      await page.goto('/library/my-files', { waitUntil: 'domcontentloaded' });
      await page.getByTestId('explorer-add').click({ timeout: 20_000 });
      await page.getByTestId('add-file-option').click();
      await page.getByTestId('add-input').fill('Reflection');
      await expect(page.getByText('.txt', { exact: true })).toHaveCount(0);
      await reviewScreenshot(page, `explorer-new-document-${mode}.png`);
      await page.getByTestId('confirm-create').click();
      const row = page.locator('[data-resource-name="Reflection"]');
      await expect(row).toBeVisible();
      await row.getByTestId('item-toolbar-menu').click();
      await page.getByRole('menuitem', { name: 'Rename', exact: true }).click();
      const rename = page.getByRole('dialog', { name: 'Rename Document' });
      await expect(rename.getByRole('textbox')).toHaveValue('Reflection');
      await expect(rename.getByText('.txt', { exact: true })).toHaveCount(0);
      await rename.getByRole('textbox').fill('Study reflection');
      await rename.getByRole('button', { name: 'Rename', exact: true }).click();
      await expect(
        page.locator('[data-resource-name="Study reflection"]')
      ).toBeVisible();
      await expect(
        page.getByText('Study reflection.txt', { exact: true })
      ).toHaveCount(0);
    });

    test('admin config loads, validates, and recovers from a concurrent change', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/user': {
          _id: 'administrator',
          firstname: 'Test',
          lastname: 'Admin',
          roles: ['admin'],
        },
      });
      let config = { limits: { ...defaultProductLimits }, revision: 0 };
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      let firstRead = true;
      let saves = 0;
      await page.route('http://localhost:4005/admin/config', async (route) => {
        if (route.request().method() === 'PATCH') {
          saves++;
          const body = route.request().postDataJSON();
          if (saves === 1) {
            config = {
              limits: { ...defaultProductLimits, maxDocumentLines: 250 },
              revision: 1,
            };
            return route.fulfill({
              status: 409,
              json: {
                message:
                  'Configuration changed in another session. Reload the settings before saving.',
              },
            });
          }
          expect(body.revision).toBe(config.revision);
          config = { limits: body.limits, revision: config.revision + 1 };
        } else if (firstRead) {
          firstRead = false;
          await pending;
        }
        await route.fulfill({ json: config });
      });
      await page.goto('/admin/config', { waitUntil: 'domcontentloaded' });
      const content = page.getByRole('region', { name: 'Admin content' });
      await expect(content).toBeVisible({ timeout: 20_000 });
      await expect(
        page
          .getByRole('complementary', { name: 'Admin navigation' })
          .getByRole('link')
          .last()
      ).toHaveText('Config');
      const ring = content.locator('[data-loading-ring]');
      await expect(ring).toBeVisible();
      const bounds = (await content.boundingBox())!;
      const loading = (await ring.boundingBox())!;
      expect(
        Math.abs(loading.x + loading.width / 2 - bounds.x - bounds.width / 2)
      ).toBeLessThan(2);
      expect(
        Math.abs(loading.y + loading.height / 2 - bounds.y - bounds.height / 2)
      ).toBeLessThan(2);
      release();
      const lines = page.getByRole('spinbutton', {
        name: 'Lines per document',
      });
      await expect(lines).toHaveValue('300');
      await reviewScreenshot(page, `admin-config-${mode}.png`);
      await lines.fill('0');
      await page.getByRole('button', { name: 'Save configuration' }).click();
      expect(saves).toBe(0);
      await lines.fill('350');
      await page.getByRole('button', { name: 'Save configuration' }).click();
      await expect(
        page.getByText('Configuration changed in another session.', {
          exact: false,
        })
      ).toBeVisible();
      await page.getByRole('button', { name: 'Reload saved settings' }).click();
      await expect(lines).toHaveValue('250');
      await lines.fill('200');
      await page.getByRole('button', { name: 'Save configuration' }).click();
      await expect(
        page.getByRole('status').filter({ hasText: 'Configuration saved.' })
      ).toBeVisible();
      await expect(lines).toHaveValue('200');
      expect(config.limits.maxDocumentLines).toBe(200);
      await page.getByRole('button', { name: 'Use defaults' }).click();
      await expect(lines).toHaveValue('300');
      expect(saves).toBe(2);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      ).toBe(true);
    });

    test('admin config error fills its panel and can be retried', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/user': { _id: 'administrator', roles: ['admin'] },
      });
      let fail = true;
      await page.route('http://localhost:4005/admin/config', (route) =>
        fail
          ? route.fulfill({
              status: 500,
              json: { message: 'Temporarily unavailable' },
            })
          : route.fulfill({
              json: { limits: defaultProductLimits, revision: 0 },
            })
      );
      await page.goto('/admin/config', { waitUntil: 'domcontentloaded' });
      const content = page.getByRole('region', { name: 'Admin content' });
      const error = content
        .getByText('Oops! Something went wrong.')
        .locator('../..');
      await expect(error).toBeVisible();
      const bounds = (await content.boundingBox())!;
      const alert = (await error.boundingBox())!;
      expect(
        Math.abs(alert.x + alert.width / 2 - bounds.x - bounds.width / 2)
      ).toBeLessThan(2);
      expect(
        Math.abs(alert.y + alert.height / 2 - bounds.y - bounds.height / 2)
      ).toBeLessThan(2);
      fail = false;
      await page.getByRole('button', { name: 'Retry loading text' }).click();
      await expect(
        page.getByRole('spinbutton', { name: 'Lines per document' })
      ).toHaveValue('300');
    });

    test('navbar dropdowns open without changing the current route', async ({
      page,
      hasTouch,
    }) => {
      await mockAccount(page, {
        '/user': {
          _id: 'reader',
          firstname: 'Test',
          lastname: 'Reader',
          roles: ['admin'],
        },
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/books': [],
      });
      await page.goto('/library/books');

      for (const name of ['Features', 'Notifications', 'Me']) {
        const trigger = page.getByRole('button', { name, exact: true });
        const menu = page.getByRole('menu', { name, exact: true });
        const activate = () => (hasTouch ? trigger.tap() : trigger.click());
        await activate();
        await expect(menu).toBeVisible();
        await activate();
        await expect(menu).toBeHidden();
        await expect(trigger).toHaveCSS('outline-style', 'none');

        await trigger.press('Enter');
        await expect(menu).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveCSS('outline-style', 'solid');
        await expect(trigger).toHaveCSS(
          'outline-color',
          mode === 'dark' ? 'rgb(106, 226, 217)' : 'rgb(30, 133, 127)'
        );
      }

      await page.getByRole('button', { name: 'Features', exact: true }).click();
      const features = page.getByRole('menu', { name: 'Features' });
      const familyTree = features.getByRole('menuitem', {
        name: 'Family Tree',
      });
      const familyTreeIcon = familyTree.locator('svg');
      const appsIcon = features
        .getByRole('menuitem', { name: 'Apps' })
        .locator('svg');
      for (const icon of [familyTreeIcon, appsIcon]) {
        await expect(icon).toBeVisible();
        await expect(icon).toHaveCSS('width', '20px');
        await expect(icon).toHaveCSS('height', '20px');
        await expect(icon.locator('..')).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
      }
      await expect(appsIcon).toHaveCSS('fill', 'rgb(39, 166, 159)');
      await expect(features).toBeInViewport({ ratio: 1 });
      const familyTreeLabel = familyTree.getByText('Family Tree', {
        exact: true,
      });
      await familyTreeLabel.hover();
      await expect(familyTreeLabel).toHaveCSS('cursor', 'pointer');
      await page.keyboard.press('Escape');
      await expect(features).toBeHidden();

      await page.getByRole('button', { name: 'Notifications' }).click();
      const notifications = page.getByRole('menu', { name: 'Notifications' });
      await expect(notifications.getByRole('menuitem')).toHaveCount(5);
      await expect(notifications.getByRole('menuitem').first()).toHaveCSS(
        'cursor',
        'pointer'
      );
      await expect(notifications).toBeInViewport({ ratio: 1 });
      await expect(page).toHaveURL('/library/books');
      await page.keyboard.press('Escape');
      await expect(notifications).toBeHidden();

      const me = page.getByRole('button', { name: 'Me', exact: true });
      await me.press('Enter');
      const account = page.getByRole('menu', { name: 'Me', exact: true });
      await expect(account.getByText('Test Reader')).toBeVisible();
      await expect(page).toHaveURL('/library/books');
      await expect(account.getByRole('menuitem', { name: 'Logout' })).toHaveCSS(
        'cursor',
        'pointer'
      );
      await page.keyboard.press('Escape');
      await expect(account).toBeHidden();
      await me.click();
      await account.getByRole('menuitem', { name: 'Admin' }).click();
      await expect(page).toHaveURL('/admin/superboard/analytics');
    });

    test('Trash shows folder and file icons', async ({ page }, info) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources/is-trash-empty': false,
        '/resources/trash': [
          {
            _id: 'deleted-folder',
            name: 'Drafts',
            type: 'folder',
            path: 'my-files/Drafts',
            deleted: true,
            deletedAt: date,
            empty: true,
          },
          {
            _id: 'deleted-file',
            name: 'Study notes.txt',
            type: 'file',
            path: 'my-files/Study notes.txt',
            deleted: true,
            deletedAt: date,
          },
        ],
      });
      await page.goto('/library/trash', { waitUntil: 'domcontentloaded' });
      const folderIcon = page
        .getByTestId('folder-item')
        .getByRole('button', { name: /^Drafts/ })
        .locator('svg');
      await expect(folderIcon).toBeVisible();
      const folderFills = folderIcon.locator('path[fill^="url("]');
      await expect(folderFills).toHaveCount(6);
      expect(
        await folderFills.evaluateAll((paths) =>
          paths.every((path) => {
            const gradientId = path.getAttribute('fill')!.slice(5, -1);
            return (
              document.getElementById(gradientId)?.closest('svg') ===
              path.closest('svg')
            );
          })
        )
      ).toBe(true);

      const fileIcon = page
        .getByTestId('file-item')
        .getByRole('button', { name: /^Study notes/ })
        .locator('svg');
      await expect(fileIcon).toBeVisible();
      const fileFill = 'rgb(39, 166, 159)';
      await expect(fileIcon.locator('path')).toHaveCSS('fill', fileFill);
      await expect(fileIcon.locator('polygon')).toHaveCSS('fill', fileFill);
      const path = info.outputPath('trash-item-icons.png');
      await page.screenshot({ path });
      await info.attach('trash-item-icons', { path, contentType: 'image/png' });
    });

    test('Library Books and Trash', async ({ page }, info) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/books': [
          {
            _id: 'quran',
            uuid: 'indopak',
            label: 'The Quran',
            image: 'quran-cover.jpg',
            createdAt: '2026-01-01T00:00:00Z',
          },
        ],
        '/resources/is-trash-empty': true,
        '/resources/trash': [],
      });
      await page.goto('/library/books');
      await expect(page.getByTestId('explorer-reading-book')).toBeVisible();
      await expect(page.getByRole('img', { name: 'The Quran' })).toHaveCSS(
        'opacity',
        '1'
      );
      const views = page.getByRole('navigation', { name: 'Library views' });
      await expect(page.getByRole('button', { name: 'Favourites' })).toHaveCSS(
        'border-top-width',
        '0px'
      );
      const files = views.getByRole('link', { name: 'My Files' });
      const trash = views.getByRole('link', { name: 'Trash' });
      const trashTint = trash.locator('svg stop').first();
      const inactiveColor = await files.evaluate(
        (link) => getComputedStyle(link).color
      );
      await expect(trashTint).toHaveCSS('stop-color', inactiveColor);
      if (info.project.name === 'desktop') {
        await trash.hover();
        const hoverColor = await trash.evaluate(
          (link) => getComputedStyle(link).color
        );
        expect(hoverColor).not.toBe(inactiveColor);
        await expect(trashTint).toHaveCSS('stop-color', hoverColor);
        await page.mouse.move(0, 0);
      }
      const book = page.getByTestId('explorer-reading-book');
      await expect(book.getByText('The Quran', { exact: true })).toHaveCSS(
        'white-space',
        'nowrap'
      );
      await expect(book.locator('.book-frame')).toBeVisible();
      await expect(book.locator('.hardcover_front')).toHaveCSS(
        'transition-duration',
        '0s'
      );
      await reviewScreenshot(page, `explorer-${mode}.png`);
      if (info.project.name === 'mobile') {
        const booksSearch = page.getByPlaceholder('Search books');
        await booksSearch.click();
        await expect(views).toBeHidden();
        await expect(booksSearch).toBeFocused();
        const closeSearch = page.getByRole('button', { name: 'Close search' });
        await expect(closeSearch).toBeVisible();
        const searchBox = (await booksSearch.boundingBox())!;
        const closeBox = (await closeSearch.boundingBox())!;
        expect(searchBox.width).toBeGreaterThan(
          page.viewportSize()!.width - 32
        );
        expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(
          searchBox.x + searchBox.width
        );
        await reviewScreenshot(page, `explorer-open-search-${mode}.png`);
        await booksSearch.fill('Quran');
        await closeSearch.click();
        await expect(views).toBeVisible();
        await expect(booksSearch).toHaveValue('');
        await expect(closeSearch).toBeHidden();
      }
      const folders = [
        'Quran study',
        'Reading notes',
        'Study circle',
        'Family archive',
        'Arabic practice',
        'Ramadan plans',
      ].map((name, index) => ({
        _id: `folder-${index}`,
        name,
        type: 'folder',
        path: `my-files/${name}`,
        accessedAt: date,
        empty: false,
        pinned: index < 3,
      }));
      const sampleFiles = [
        'Surah reflection.txt',
        'Reading list.pdf',
        'Study circle agenda.txt',
        'Arabic vocabulary.txt',
        'Family notes.txt',
        'Ramadan checklist.txt',
      ].map((name, index) => ({
        _id: `file-${index}`,
        name,
        type: 'file',
        accessedAt: new Date(
          Date.parse(date) + (6 - index) * 3600000
        ).toISOString(),
      }));

      await mockAccount(page, {
        '/resources/overview': {
          pinned: folders.slice(0, 3),
          quickAccess: folders.slice(3),
        },
      });
      await page.route('http://localhost:4005/resources?path=*', (route) =>
        route.fulfill({
          json:
            new URL(route.request().url()).searchParams.get('path') ===
            'my-files'
              ? [...folders, ...sampleFiles]
              : [],
        })
      );
      await files.click();
      const sidebar = page.getByRole('navigation', {
        name: 'Explorer navigation',
      });
      const sidebarToggle = page.getByRole('button', {
        name: 'Toggle sidebar',
      });
      const details = page.getByRole('complementary', { name: 'Details' });
      const detailsToggle = page.getByRole('button', { name: 'Details' });
      const leftBand = sidebarToggle.locator('svg rect[x="3"][width="6"]');
      const rightBand = detailsToggle.locator('svg rect[x="15"][width="6"]');
      const brandColor =
        mode === 'dark' ? 'rgb(106, 226, 217)' : 'rgb(22, 101, 97)';
      const desktop = info.project.name === 'desktop';
      await expect(sidebarToggle.locator('svg')).toHaveCSS('width', '24px');
      await expect(leftBand).toHaveCSS('stroke', brandColor);
      await expect(sidebarToggle).toHaveAttribute(
        'aria-expanded',
        String(desktop)
      );
      await expect(leftBand).toHaveAttribute(
        'fill',
        desktop ? 'currentColor' : 'none'
      );
      if (desktop) {
        await expect(sidebar).toBeVisible();
        await expect(details).toBeVisible();
        await expect(
          details.getByText('Select a file or folder to see its details.', {
            exact: true,
          })
        ).toBeVisible();
        await expect(detailsToggle.locator('svg')).toHaveCSS('width', '24px');
        await expect(rightBand).toHaveCSS('fill', brandColor);
        await expect(detailsToggle).toHaveCSS('color', brandColor);
      } else {
        await expect(sidebar).toBeHidden();
        await expect(detailsToggle).toBeHidden();
        await expect(details).toBeHidden();
      }
      await expect(
        page.getByRole('heading', { name: 'Quick access' })
      ).toBeVisible();
      await page
        .getByRole('button', { name: 'All files', exact: true })
        .click();
      await expect(page.getByTestId('file-item').first()).toBeVisible();
      await page.mouse.move(0, 0);
      await screenshot(page, `explorer-files-${mode}.png`);

      if (desktop) {
        await detailsToggle.click();
        await expect(details).toBeHidden();
        await expect(rightBand).toHaveAttribute('fill', 'none');
        await expect(rightBand).toHaveCSS('stroke', brandColor);
        await expect(detailsToggle).toHaveCSS('color', brandColor);
        await detailsToggle.hover();
        await expect(rightBand).toHaveCSS('stroke', brandColor);
        await expect(detailsToggle).toHaveCSS('color', brandColor);
        await detailsToggle.click();
        await expect(details).toBeVisible();
        await expect(rightBand).toHaveCSS('fill', brandColor);
        await expect(detailsToggle).toHaveCSS('color', brandColor);
        await sidebarToggle.click();
        await expect(sidebar).toBeHidden();
        await expect(leftBand).toHaveAttribute('fill', 'none');
        await page.mouse.move(0, 0);
        await expect(leftBand).toHaveCSS('stroke', brandColor);
        await sidebarToggle.hover();
        await expect(leftBand).toHaveCSS('stroke', brandColor);
      }
      await sidebarToggle.click();
      await expect(sidebar).toBeVisible();
      await expect(leftBand).toHaveAttribute('fill', 'currentColor');
      const pinnedDivider = sidebar.getByRole('separator');
      await expect(pinnedDivider).toBeVisible();
      await expect(pinnedDivider).toHaveCSS('border-top-width', '1px');
      const pinnedBox = (await sidebar
        .getByRole('link', { name: 'Study circle', exact: true })
        .boundingBox())!;
      const dividerBox = (await pinnedDivider.boundingBox())!;
      const foldersBox = (await sidebar
        .getByRole('region', { name: 'Folder tree' })
        .boundingBox())!;
      await expect(sidebar.getByText('Pinned', { exact: true })).toHaveCount(0);
      await expect(sidebar.getByText('Folders', { exact: true })).toHaveCount(
        0
      );
      expect(dividerBox.y).toBeGreaterThan(pinnedBox.y + pinnedBox.height);
      expect(dividerBox.y + dividerBox.height).toBeLessThan(foldersBox.y);
      if (!desktop) {
        await page.mouse.move(0, 0);
        await screenshot(page, `explorer-sidebar-${mode}.png`);
        await page.getByRole('button', { name: 'Close sidebar' }).click();
        await expect(sidebar).toBeHidden();
        await expect(leftBand).toHaveAttribute('fill', 'none');
      }

      const sample = page.locator(
        '[data-resource-name="Surah reflection.txt"]'
      );
      // File names open Suhuf now; exercise Explorer actions without opening the file.
      await sample
        .getByRole('button', { name: 'Actions for Surah reflection.txt' })
        .click();
      await expect(
        page.getByTestId('move-to-trash').locator('svg')
      ).toHaveAttribute('viewBox', '0 0 64 64');
      await page.keyboard.press('Escape');

      if (!desktop) await sidebarToggle.click();
      const foldersTree = sidebar.getByTestId('resource-tree-node');
      await foldersTree
        .getByRole('button', { name: 'Quran study', exact: true })
        .click();
      await expect(page).toHaveURL('/library/my-files/Quran%20study');
      if (!desktop) {
        await expect(sidebar).toBeHidden();
        await sidebarToggle.click();
      }
      await sidebar.getByRole('link', { name: 'Recycle Bin' }).click();
      await expect(page).toHaveURL('/library/trash');
      const notice = page.getByTestId('recycle-bin-notice');
      await expect(notice).toBeVisible();
      await expect(notice).toHaveText(
        'Items in trash will be automatically deleted after 30 days'
      );
      if (!desktop)
        await expect(
          page.getByRole('button', { name: 'Back', exact: true })
        ).toBeEnabled();
      await page.mouse.move(0, 0);
      await screenshot(page, `trash-${mode}.png`);
      if (!desktop) {
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await expect(page).toHaveURL('/library/my-files/Quran%20study');
        await page
          .getByRole('button', { name: 'Forward', exact: true })
          .click();
        await expect(page).toHaveURL('/library/trash');
      }

      await mockAccount(page, {
        '/resources/is-trash-empty': false,
        '/resources/overview': { pinned: folders.slice(0, 3), quickAccess: [] },
        '/resources/trash': [
          {
            _id: 'study-notes',
            name: 'Study notes.txt',
            type: 'file',
            path: 'my-files/Quran study/Study notes.txt',
            deleted: true,
            deletedAt: date,
          },
        ],
      });
      await page.reload();
      const fileRow = page.getByTestId('file-item');
      await expect(
        fileRow.getByText('Study notes.txt', { exact: true })
      ).toBeVisible();
      const noticeBox = (await notice.boundingBox())!;
      const fileBox = (await fileRow.boundingBox())!;
      expect(noticeBox.x).toBeCloseTo(fileBox.x);
      expect(noticeBox.width).toBeCloseTo(fileBox.width);
      if (!desktop) await sidebarToggle.click();
      const bin = sidebar.getByRole('link', { name: 'Recycle Bin' });
      await expect(bin.locator('svg stop').first()).toHaveCSS(
        'stop-color',
        'rgb(39, 166, 159)'
      );
      await expect(bin.locator('svg path')).toHaveCount(8);
      if (!desktop)
        await page.getByRole('button', { name: 'Close sidebar' }).click();
      await page.mouse.move(0, 0);
      await screenshot(page, `trash-full-${mode}.png`);

      if (!desktop) await sidebarToggle.click();
      await page.getByTestId('trash-actions-menu').click();
      await expect(
        page.getByTestId('empty-trash').locator('svg')
      ).toHaveAttribute('viewBox', '0 0 64 64');
      await expect(page.getByRole('menu')).toHaveScreenshot(
        `trash-actions-${mode}.png`
      );
      await page.keyboard.press('Escape');
      if (!desktop && (await sidebar.isVisible()))
        await page.getByRole('button', { name: 'Close sidebar' }).click();

      await page
        .getByTestId('file-item')
        .getByTestId('item-toolbar-menu')
        .click();
      await expect(page.getByTestId('delete').locator('svg')).toHaveAttribute(
        'viewBox',
        '0 0 64 64'
      );
    });

    test('Explorer keeps Books in view while folders scroll', async ({
      page,
    }, info) => {
      test.setTimeout(90_000);
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/books': [],
      });
      const branch = { _id: 'study', name: 'Study', type: 'folder' };
      const pins = Array.from({ length: 30 }, (_, index) => ({
        _id: `pin-${index + 1}`,
        name: `Pinned ${index + 1}`,
        type: 'folder',
        path: `my-files/Pinned ${index + 1}`,
      }));
      let pinCount = 0;
      await page.route('http://localhost:4005/resources/overview', (route) =>
        route.fulfill({
          json: { pinned: pins.slice(0, pinCount), quickAccess: [] },
        })
      );
      const folders = Array.from({ length: 30 }, (_, index) => ({
        _id: `unit-${index + 1}`,
        name: `Unit ${index + 1}`,
        type: 'folder',
        empty: true,
      }));
      const longFolderName = 'Study notes and references for the reading group';
      await page.route(
        /^http:\/\/localhost:4005\/resources\?path=/,
        (route) => {
          const { searchParams } = new URL(route.request().url());
          return route.fulfill({
            json:
              searchParams.get('path') === 'my-files'
                ? [branch]
                : pinCount === 30
                  ? [
                      {
                        _id: 'long-folder',
                        name: longFolderName,
                        type: 'folder',
                      },
                      ...folders,
                    ]
                  : folders,
          });
        }
      );
      const sidebar = page.getByRole('navigation', {
        name: 'Explorer navigation',
      });
      const openFiles = async () => {
        await page.goto('/library/my-files');
        if (info.project.name === 'mobile') {
          await page.getByRole('button', { name: 'Toggle sidebar' }).click();
        }
      };
      await openFiles();
      await expect(sidebar.getByRole('separator')).toHaveCount(0);
      const tree = sidebar.getByRole('region', { name: 'Folder tree' });
      const treeScroll = tree.locator('[data-scroll-fade]');
      const pinned = sidebar.getByRole('region', { name: 'Pinned folders' });
      const pinnedScroll = pinned.locator('[data-scroll-fade]');
      const expandStudy = tree.getByRole('button', {
        name: 'Expand Study',
        exact: true,
      });
      const books = sidebar.getByRole('link', { name: 'Books', exact: true });
      await expect(books.locator('svg path').first()).toHaveCSS(
        'fill',
        mode === 'dark' ? 'rgb(106, 226, 217)' : 'rgb(39, 166, 159)'
      );
      await expandStudy.click({ trial: true });
      await expect(treeScroll).toHaveAttribute('data-scroll-fade', '');
      const shortBooks = (await books.boundingBox())!;
      await expandStudy.click();
      const lastFolder = sidebar.getByRole('button', {
        name: 'Unit 30',
        exact: true,
      });
      await expect(lastFolder).toBeAttached();
      await expect(treeScroll).toHaveAttribute('data-scroll-fade', 'bottom');
      const firstBranch = tree
        .getByTestId('resource-tree-node')
        .filter({ hasText: 'Unit 1' })
        .first()
        .locator('..');
      expect(
        await firstBranch.evaluate(
          (element) =>
            getComputedStyle(element, '::before').borderBottomLeftRadius
        )
      ).toBe('7px');
      await books.click({ trial: true });
      await expect(lastFolder).not.toBeInViewport();
      await expect(books).toBeInViewport({ ratio: 1 });
      const booksPosition = (await books.boundingBox())!;
      expect(booksPosition.y).toBeGreaterThan(shortBooks.y);
      await lastFolder.scrollIntoViewIfNeeded();
      await expect(lastFolder).toBeInViewport({ ratio: 1 });
      await expect(treeScroll).toHaveAttribute('data-scroll-fade', 'top');
      await expect(books).toBeInViewport({ ratio: 1 });
      expect(await books.boundingBox()).toEqual(booksPosition);
      await page.mouse.move(0, 0);
      await expect(sidebar).toHaveScreenshot(
        `explorer-scroll-folders-${mode}.png`
      );

      pinCount = 1;
      await openFiles();
      await expect(
        pinned.getByRole('link', { name: 'Pinned 1' })
      ).toBeVisible();
      await expect(pinnedScroll).toHaveAttribute('data-scroll-fade', '');
      await expandStudy.click();
      await expect(lastFolder).toBeAttached();
      await books.click({ trial: true });
      // The sidebar reallocates height after ResizeObserver measures the expanded tree.
      await expect
        .poll(async () => {
          const [shortPinned, tallTree] = await Promise.all([
            pinned.boundingBox(),
            tree.boundingBox(),
          ]);
          return tallTree!.height - shortPinned!.height * 2;
        })
        .toBeGreaterThan(0);
      await expect
        .poll(async () => (await books.boundingBox())!.y)
        .toBeCloseTo(booksPosition.y, 0);

      pinCount = 30;
      await openFiles();
      await expect(
        pinned.getByRole('link', { name: 'Pinned 1', exact: true })
      ).toBeVisible();
      await expandStudy.click();
      await expect(lastFolder).toBeAttached();
      const lastPin = pinned.getByRole('link', {
        name: 'Pinned 30',
        exact: true,
      });
      await expect(lastPin).toBeAttached();
      await books.click({ trial: true });
      await expectExplorerScrollbar(pinnedScroll, mode);
      await expectExplorerScrollbar(treeScroll, mode);
      await expect(pinnedScroll).toHaveAttribute('data-scroll-fade', 'bottom');
      await expect
        .poll(async () => {
          const [pinnedBox, treeBox] = await Promise.all([
            pinned.boundingBox(),
            tree.boundingBox(),
          ]);
          return Math.abs(pinnedBox!.height - treeBox!.height);
        })
        .toBeLessThanOrEqual(1);
      const topLinks = await Promise.all(
        ['My Files', 'Recycle Bin'].map((name) =>
          sidebar.getByRole('link', { name, exact: true }).boundingBox()
        )
      );
      await pinnedScroll.evaluate((element) => {
        element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
      });
      await expect(pinnedScroll).toHaveAttribute(
        'data-scroll-fade',
        'top bottom'
      );
      await page.mouse.move(0, 0);
      await expect(pinned).toHaveScreenshot(
        `explorer-scroll-pinned-${mode}.png`
      );
      await lastPin.scrollIntoViewIfNeeded();
      await expect(lastPin).toBeInViewport({ ratio: 1 });
      await expect(pinnedScroll).toHaveAttribute('data-scroll-fade', 'top');
      expect(await treeScroll.evaluate((element) => element.scrollTop)).toBe(0);
      const lastFolderLabel = lastFolder.getByText('Unit 30', { exact: true });
      await lastFolderLabel.scrollIntoViewIfNeeded();
      await expect(lastFolderLabel).toBeInViewport({ ratio: 1 });
      await expect(lastPin).toBeInViewport({ ratio: 1 });
      expect(await books.boundingBox()).toEqual(booksPosition);
      expect(
        await Promise.all(
          ['My Files', 'Recycle Bin'].map((name) =>
            sidebar.getByRole('link', { name, exact: true }).boundingBox()
          )
        )
      ).toEqual(topLinks);
      await expectFullTreeLabel(
        treeScroll,
        tree.getByText(longFolderName, { exact: true })
      );
      await books.click();
      await expect(page).toHaveURL('/library/books');
    });

    test('Explorer splits Quick access from the file list and switches views', async ({
      page,
    }) => {
      const viewport = page.viewportSize()!;
      await page.setViewportSize({ width: viewport.width, height: 520 });
      const folders = Array.from({ length: 8 }, (_, index) => ({
        _id: `folder-${index}`,
        name: `Study folder ${index + 1}`,
        type: 'folder',
        path: `my-files/Study folder ${index + 1}`,
        pinned: index === 0,
      }));
      const notes = Array.from({ length: 24 }, (_, index) => ({
        _id: `note-${index}`,
        name: `Note ${index + 1}.txt`,
        type: 'file',
        accessedAt: index < 23 ? date : undefined,
      }));
      await mockAccount(page, {
        '/resources/overview': { pinned: folders.slice(0, 1), quickAccess: [] },
        '/resources': [...folders, ...notes],
      });
      await page.goto('/library/my-files');

      const content = page.getByTestId('explorer-content');
      const quick = content.getByRole('region', { name: 'Quick access' });
      const list = content.getByRole('region', { name: 'File list' });
      const tabs = content.getByLabel('File categories');
      const details = page.getByRole('complementary', { name: 'Details' });
      const hasDetails = viewport.width >= 992;
      await expectExplorerScrollbar(quick, mode);
      await expectExplorerScrollbar(list, mode);
      await expectExplorerScrollbar(
        page.getByRole('navigation', { name: 'Location' }),
        mode
      );
      if (hasDetails) {
        await expectExplorerScrollbar(details, mode);
        await expect(
          details.getByRole('heading', { name: 'All files' })
        ).toBeVisible();
        await expect(
          details.getByText('32 items', { exact: true })
        ).toBeVisible();
      }
      const allFiles = tabs.getByRole('button', {
        name: 'All files',
        exact: true,
      });
      const favorites = tabs.getByRole('button', {
        name: 'Favorites',
        exact: true,
      });
      await expect(allFiles).toHaveAttribute('aria-pressed', 'true');
      if (hasDetails) {
        const iconPaths = await allFiles
          .locator('svg path')
          .evaluateAll((paths) => paths.map((path) => path.getAttribute('d')));
        expect(
          await details
            .locator('svg path')
            .evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))
        ).toEqual(iconPaths);
      }
      if (!hasDetails)
        await page.getByRole('button', { name: 'Toggle sidebar' }).click();
      const treeItems = page
        .getByRole('region', { name: 'Folder tree' })
        .getByRole('button', { name: /^(Study folder|Note )/ });
      const rowNames = [...folders, ...notes].map(({ name }) => name);
      await expect(treeItems).toHaveText(rowNames);
      expect(
        await list
          .locator('[data-resource-name]')
          .evaluateAll((rows) =>
            rows.map((row) => row.getAttribute('data-resource-name'))
          )
      ).toEqual(rowNames);
      if (!hasDetails)
        await page.getByRole('button', { name: 'Close sidebar' }).click();
      await expect(tabs.getByRole('button')).toHaveCount(3);
      await expect(
        tabs.getByRole('button', { name: 'Shared', exact: true })
      ).toBeDisabled();
      const mainBox = (await content.boundingBox())!;
      const quickBox = (await quick.boundingBox())!;
      const tabsBox = (await tabs.boundingBox())!;
      expect(quickBox.height).toBeCloseTo(mainBox.height * 0.35, 0);
      const listBox = (await list.boundingBox())!;
      expect(tabsBox.height + listBox.height).toBeCloseTo(
        mainBox.height * 0.65,
        0
      );
      expect(tabsBox.y).toBeCloseTo(quickBox.y + quickBox.height, 0);
      const scrollToEnd = (element: HTMLElement) => {
        element.scrollTop = element.scrollHeight;
        return element.scrollTop;
      };
      expect(await quick.evaluate(scrollToEnd)).toBeGreaterThan(0);
      expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
      const quickOffset = await quick.evaluate((element) => element.scrollTop);
      expect(await list.evaluate(scrollToEnd)).toBeGreaterThan(0);
      expect(await quick.evaluate((element) => element.scrollTop)).toBe(
        quickOffset
      );
      expect(await tabs.boundingBox()).toEqual(tabsBox);
      await expect(
        list.getByText('Note 24.txt', { exact: true })
      ).toBeInViewport({ ratio: 1 });
      if (hasDetails) {
        await list.getByText('Note 24.txt', { exact: true }).click();
        await expect(
          details.getByRole('heading', { name: 'Note 24.txt' })
        ).toBeVisible();
      }

      await favorites.click();
      await expect(
        list.getByText('No favorites yet', { exact: true })
      ).toBeVisible();
      await expect(list.getByTestId('folder-item')).toHaveCount(0);
      await expect(list.getByTestId('file-item')).toHaveCount(0);
      await expect(
        quick.getByText('Pinned folder', { exact: true })
      ).toHaveCount(1);
      if (hasDetails) {
        await expect(
          details.getByRole('heading', { name: 'Favorites' })
        ).toBeVisible();
        await expect(
          details.getByText('0 items', { exact: true })
        ).toBeVisible();
      }
      await allFiles.click();
      if (hasDetails) {
        await expect(
          details.getByRole('heading', { name: 'All files' })
        ).toBeVisible();
      }

      const view = page.getByRole('button', { name: 'View', exact: true });
      const menu = page.getByRole('menu', { name: 'View', exact: true });
      const option = (name: string) =>
        menu.getByRole('menuitemradio', { name, exact: true });
      const first = list.getByTestId('file-item').first();
      const gridItems = list.locator('[data-resource-name]');
      const contentHeight = (await first.boundingBox())!.height;
      await expect(first.getByText('My Files', { exact: true })).toBeVisible();
      await view.click();
      await expectExplorerScrollbar(menu, mode);
      await expect(menu.getByRole('menuitemradio')).toHaveCount(4);
      await expect(option('Content')).toHaveAttribute('aria-checked', 'true');
      await page.evaluate(() => document.fonts.ready);
      await expect(menu).toHaveScreenshot(`explorer-view-menu-${mode}.png`);
      await option('List').click();
      await expect(first.getByText('My Files', { exact: true })).toHaveCount(0);
      expect((await first.boundingBox())!.height).toBeLessThan(contentHeight);

      for (const [name, width] of [
        ['Small icons', '22px'],
        ['Large icons', '48px'],
      ]) {
        await view.click();
        await option(name).click();
        await expect(
          first.getByRole('button').first().locator('svg')
        ).toHaveCSS('width', width);
        await expect(first.getByTestId('item-toolbar-menu')).toBeVisible();
        const firstBox = (await gridItems.first().boundingBox())!;
        const secondBox = (await gridItems.nth(1).boundingBox())!;
        expect(secondBox.x).toBeGreaterThan(firstBox.x);
        expect(secondBox.y).toBeCloseTo(firstBox.y, 0);
        await view.click();
        await expect(option(name)).toHaveAttribute('aria-checked', 'true');
        await page.keyboard.press('Escape');
      }
      await list
        .getByTestId('file-item')
        .first()
        .getByTestId('item-toolbar-menu')
        .click();
      await expect(page.getByTestId('rename')).toBeVisible();
      await page.keyboard.press('Escape');
      await view.click();
      await option('Content').click();
      await expect(first.getByText('My Files', { exact: true })).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Details', exact: true })
      ).toHaveCount(viewport.width >= 992 ? 1 : 0);
    });

    test('Explorer document menus preserve keyboard and pointer focus', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [
          { _id: 'notes', name: 'Notes', type: 'file', fileFormat: 'document' },
        ],
      });
      await page.goto('/library/my-files');
      const toolbar = page.getByLabel('Explorer commands');
      const toolbarBackground = await toolbar.evaluate(
        (element) => getComputedStyle(element).backgroundColor
      );
      const menu = page.getByRole('menu');
      for (const name of ['Sort', 'View']) {
        const trigger = toolbar.getByRole('button', { name, exact: true });
        await trigger.click();
        await expect(menu).toHaveCSS('background-color', toolbarBackground);
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveCSS('outline-style', 'none');
      }
      const newButton = page.getByTestId('explorer-add');
      await newButton.click();
      await expectExplorerScrollbar(menu, mode);
      await expect(menu).toHaveCSS('background-color', toolbarBackground);
      const fileOption = menu.getByRole('menuitem', {
        name: 'Document',
        exact: true,
      });
      const folderOption = menu.getByRole('menuitem', {
        name: 'Folder',
        exact: true,
      });
      await expect(fileOption).toHaveCSS('outline-style', 'none');
      await expect(folderOption).toHaveCSS('outline-style', 'none');
      await fileOption.click();
      await expect(menu.getByText('.txt', { exact: true })).toHaveCount(0);
      const nameInput = page.getByTestId('add-input');
      await nameInput.pressSequentially('Sample notes');
      await nameInput.press('Escape');
      await expect(menu).toBeHidden();
      await expect(newButton).toBeFocused();
      await expect(newButton).toHaveCSS('outline-style', 'none');

      await newButton.press('ArrowDown');
      await expect(fileOption).toHaveAttribute('data-highlighted', '');
      await page.keyboard.press('ArrowDown');
      await expect(folderOption).toHaveAttribute('data-highlighted', '');
      await page.keyboard.press('Enter');
      const folderInput = page.getByPlaceholder('Folder name');
      await expect(folderInput).toBeFocused();
      await expect(menu.getByText('.txt', { exact: true })).toHaveCount(0);
      await folderInput.press('Escape');
      await expect(menu).toBeHidden();

      await page.getByRole('button', { name: 'Actions for Notes' }).click();
      await page.getByTestId('rename').click();
      const rename = page.getByRole('dialog', { name: 'Rename Document' });
      await expect(rename.getByRole('textbox')).toHaveValue('Notes');
      await expect(rename.getByText('.txt', { exact: true })).toHaveCount(0);
    });

    test('Explorer centers pending and error states in the file pane', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
      });
      let releaseRequest!: () => void;
      const waitForRelease = new Promise<void>((resolve) => {
        releaseRequest = resolve;
      });
      await page.route(
        'http://localhost:4005/resources?path=my-files',
        async (route) => {
          await waitForRelease;
          await route.fulfill({
            status: 500,
            json: { message: 'Files unavailable' },
          });
        }
      );
      try {
        await page.goto('/library/my-files');
        const content = page.getByTestId('explorer-content');
        const pending = page.getByTestId('explorer-loading');
        await expect(pending).toBeVisible();
        expect(await pending.boundingBox()).toEqual(
          await content.boundingBox()
        );
        releaseRequest();
        const error = page.getByTestId('explorer-error');
        await expect(error).toBeVisible();
        expect(await error.boundingBox()).toEqual(await content.boundingBox());
      } finally {
        releaseRequest();
      }
    });

    test('Suhuf fades the hidden edges of both sidebar trees', async ({
      page,
    }, testInfo) => {
      const config: SuhufConfig = {
        layout: { leftTab: 'library', isLeftTabOpen: true },
        panels: [{ active: true, direction: 'left', fileType: 'none' }],
      };
      const workspace = {
        _id: 'tree-fade-test',
        title: 'Tree fade test',
        config,
      };
      const rows = Array.from({ length: 85 }, (_, index) => String(index + 1));
      await mockAccount(page, {
        '/suhuf/tree-fade-test': workspace,
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
        '/books': rows.map((id) => ({ uuid: id, label: `Book ${id}` })),
      });
      const filesLoaded = Promise.withResolvers<void>();
      const sidebarSaved = Promise.withResolvers<void>();
      await page.route(
        'http://localhost:4005/resources?path=my-files',
        async (route) => {
          await filesLoaded.promise;
          await route.fulfill({
            json: rows.map((id) => ({
              _id: id,
              name: `Note ${id}`,
              type: 'file',
            })),
          });
        }
      );
      await page.route(
        'http://localhost:4005/suhuf/tree-fade-test/config',
        async (route) => {
          const patch: SuhufConfig = route.request().postDataJSON();
          await sidebarSaved.promise;
          Object.assign(config.layout!, patch.layout);
          await route.fulfill({ json: workspace });
        }
      );
      await page.goto('/suhuf/tree-fade-test');

      for (const [name, firstRow] of [
        ['Library', 'Book 1'],
        ['My Files', 'Note 1'],
      ]) {
        const region = page.getByRole('region', { name: `${name} sidebar` });
        if (name === 'My Files') {
          await page
            .getByRole('navigation', { name: 'Suhuf sidebar' })
            .getByRole('button', { name })
            .click();
          try {
            const skeleton = region.getByTestId('resource-tree-skeleton');
            await expect(skeleton).toHaveCSS('height', '36px');
            await expect(skeleton).toHaveCSS(
              'background-color',
              mode === 'light' ? 'rgb(222, 222, 222)' : 'rgb(41, 41, 41)'
            );
          } finally {
            filesLoaded.resolve();
          }
        }
        const first = region.getByRole('button', {
          name: firstRow,
          exact: true,
        });
        try {
          await expect(first).toBeVisible();
          if (testInfo.project.name === 'desktop') {
            await first.hover();
            await expect(first).toHaveCSS(
              'background-color',
              mode === 'light' ? 'rgb(222, 222, 222)' : 'rgb(41, 41, 41)'
            );
          }
        } finally {
          if (name === 'My Files') sidebarSaved.resolve();
        }
        const viewport = region.locator('[data-scroll-fade]');
        await expect(viewport).toHaveAttribute('data-scroll-fade', 'bottom');
        await expect(viewport).toHaveCSS('mask-image', /linear-gradient/);
        expect(
          await viewport.evaluate(
            (element) =>
              getComputedStyle(element, '::-webkit-scrollbar-button').display
          )
        ).toBe('none');
        await viewport.evaluate((element) => {
          element.scrollTop = 100;
        });
        await expect(viewport).toHaveAttribute(
          'data-scroll-fade',
          'top bottom'
        );
        await viewport.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        });
        await expect(viewport).toHaveAttribute('data-scroll-fade', 'top');
        await expect(region.getByText(name, { exact: true })).toBeInViewport();
      }
    });

    test('Suhuf restores nested folder expansion after closing its window', async ({
      page,
    }) => {
      test.setTimeout(90_000);
      const path = '/suhuf/tree-restore';
      const study = '111111111111111111111111';
      const drafts = '222222222222222222222222';
      const archive = '333333333333333333333333';
      const noteName = 'Outline and references for the next Quran study.txt';
      const config: SuhufConfig = {
        layout: { leftTab: 'files', isLeftTabOpen: true },
        panels: [{ active: true, direction: 'left', fileType: 'none' }],
      };
      const workspace = { _id: 'tree-restore', title: 'Tree restore', config };
      const windows = [
        {
          _id: 'tree-restore-window',
          type: 'Suhuf',
          typeId: { _id: workspace._id, title: workspace.title },
        },
      ];
      let studyName = 'Study';
      await mockAccount(page, {
        [path]: workspace,
        '/windows': windows,
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
        '/books': [],
      });
      await page.route(
        'http://localhost:4005/windows/tree-restore-window',
        (route) => {
          expect(route.request().method()).toBe('DELETE');
          windows.pop();
          return route.fulfill({ json: {} });
        }
      );
      await page.route(
        /^http:\/\/localhost:4005\/resources\?path=/,
        (route) => {
          const folder = new URL(route.request().url()).searchParams.get(
            'path'
          );
          const resources: Record<string, object[]> = {
            'my-files': [
              { _id: study, type: 'folder', name: studyName },
              { _id: archive, type: 'folder', name: 'Archive' },
            ],
            [`my-files/${studyName}`]: [
              { _id: drafts, type: 'folder', name: 'Drafts' },
            ],
            [`my-files/${studyName}/Drafts`]: [
              { _id: 'note', type: 'file', name: noteName },
            ],
          };
          return route.fulfill({ json: resources[folder ?? ''] ?? [] });
        }
      );
      const firstSave = Promise.withResolvers<void>();
      await page.route(`http://localhost:4005${path}/config`, async (route) => {
        const patch: SuhufConfig = route.request().postDataJSON();
        await firstSave.promise;
        if (patch.layout) Object.assign(config.layout!, patch.layout);
        if (patch.fileTreeFolders) {
          config.fileTreeFolders = {
            ...config.fileTreeFolders,
            ...patch.fileTreeFolders,
          };
        }
        await route.fulfill({ json: workspace });
      });
      await page.goto(path);

      const files = page.getByRole('region', { name: 'My Files sidebar' });
      const folderButton = (name: string) =>
        files.getByRole('button', { name });
      const outline = folderButton(noteName);
      const treeScroll = files.locator('[data-scroll-fade]');
      try {
        await expect
          .poll(() =>
            treeScroll.evaluate(
              (element) => element.scrollWidth - element.clientWidth
            )
          )
          .toBe(0);
        await folderButton('Expand Study').click();
        await folderButton('Expand Drafts').click();
        await expect(outline).toBeVisible();
        await expectFullTreeLabel(
          treeScroll,
          outline.getByText(noteName, { exact: true })
        );
        await folderButton('Collapse Study').click();
        await expect(outline).toBeHidden();
        await expect
          .poll(() =>
            treeScroll.evaluate(
              (element) => element.scrollWidth - element.clientWidth
            )
          )
          .toBe(0);
        await page.getByRole('button', { name: 'Close window' }).click();
        await page
          .getByRole('dialog')
          .getByRole('button', { name: 'Yes' })
          .click();
        await expect(page).toHaveURL('/dashboard');
      } finally {
        firstSave.resolve();
      }
      await expect
        .poll(() => config.fileTreeFolders)
        .toEqual({
          [study]: false,
          [drafts]: true,
        });
      studyName = 'Research';
      await page.goto(path);
      await expect(folderButton('Expand Research')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
      await expect(folderButton('Expand Archive')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
      await expect(outline).toBeHidden();
      await folderButton('Expand Research').click();
      await expect(folderButton('Collapse Drafts')).toHaveAttribute(
        'aria-expanded',
        'true'
      );
      await expect(outline).toBeVisible();
      await expect.poll(() => config.fileTreeFolders?.[study]).toBe(true);
    });

    test('Suhuf preserves a document draft through conflicting saves', async ({
      page,
    }, info) => {
      test.setTimeout(180_000);
      await page.addInitScript(() => {
        window.print = () => undefined;
      });
      const path = '/suhuf/document-study';
      const config: SuhufConfig = {
        layout: { leftTab: 'files', isLeftTabOpen: true, sidebarWidth: 230 },
        panels: [{ active: true, direction: 'left', fileType: 'none' }],
      };
      const workspace = {
        _id: 'document-study',
        title: 'Document study',
        config,
      };
      const file = {
        _id: 'study-document',
        name: 'Reflection',
        type: 'file',
        fileFormat: 'document',
      };
      const blockId = '3e497128-bfb2-46fb-915e-12efcb564ab1';
      const initial: NativeDocument = {
        schemaVersion: 1,
        revision: 0,
        content: {
          type: 'doc',
          content: [{ type: 'paragraph', attrs: { id: blockId } }],
        },
      };
      let saved = initial;
      let created = false;
      let unavailable = true;
      const changeOnOtherDevice = (text: string) => {
        saved = {
          ...initial,
          revision: saved.revision + 1,
          content: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                attrs: { id: blockId },
                content: [{ type: 'text', text }],
              },
            ],
          },
        };
      };
      await mockAccount(page, {
        [path]: workspace,
        '/resources/overview': { pinned: [], quickAccess: [] },
        [`/resources/${file._id}`]: {
          path: 'my-files/Reflection',
          fileFormat: 'document',
        },
      });
      await page.route(`http://localhost:4005${path}/config`, (route) => {
        const { layout, ...patch } = route
          .request()
          .postDataJSON() as SuhufConfig;
        Object.assign(config, patch);
        Object.assign(config.layout!, layout);
        return route.fulfill({ json: workspace });
      });
      await page.route(
        /^http:\/\/localhost:4005\/resources(?:\?|$)/,
        (route) => {
          if (route.request().method() === 'GET')
            return route.fulfill({ json: created ? [file] : [] });
          expect(route.request().postDataJSON()).toEqual({
            name: 'Reflection',
            type: 'file',
            fileFormat: 'document',
            path: 'my-files',
          });
          created = true;
          return route.fulfill({ status: 201, json: file });
        }
      );
      await page.route(
        `http://localhost:4005/resources/${file._id}/content`,
        (route) => {
          if (route.request().method() === 'GET')
            return route.fulfill({ json: saved });
          const draft = documentSaveSchema.parse(
            route.request().postDataJSON()
          );
          if (unavailable) {
            unavailable = false;
            return route.fulfill({
              status: 500,
              json: { message: 'Try again' },
            });
          }
          if (draft.revision !== saved.revision)
            return route.fulfill({
              status: 409,
              json: { message: 'Newer revision' },
            });
          saved = { ...draft, revision: draft.revision + 1 };
          return route.fulfill({ json: saved });
        }
      );
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      if (info.project.name === 'mobile')
        await page.getByRole('button', { name: 'More file actions' }).click();
      await page.getByRole('button', { name: 'New file', exact: true }).click();
      await page.getByRole('textbox', { name: 'File name' }).fill('Reflection');
      await page.getByRole('button', { name: 'Create', exact: true }).click();
      const writing = page.getByRole('textbox', { name: 'Document text' });
      await expect(page.locator('[data-document-line-number]')).toHaveText([
        '1',
      ]);
      const canvas = page.locator('[data-document-canvas]');
      await expect
        .poll(async () =>
          Math.abs(
            (await writing.boundingBox())!.height -
              (await canvas.boundingBox())!.height
          )
        )
        .toBeLessThan(2);
      const box = (await writing.boundingBox())!;
      await writing.click({
        position: { x: box.width - 8, y: box.height - 8 },
      });
      await expect(writing).toBeFocused();
      await expect(writing).toHaveCSS('outline-style', 'none');
      await expect(writing).toHaveCSS('box-shadow', 'none');
      const tools = page.getByRole('group', { name: 'Document tools' });
      const format = tools.getByRole('button', {
        name: 'Format text',
        exact: true,
      });
      const bold = tools.getByRole('button', { name: 'Bold', exact: true });
      const expectCenteredChevron = async () => {
        const chevron = format.locator('[data-action-group-chevron]');
        await expect(chevron).toBeVisible();
        const iconBox = (await format.locator('svg').first().boundingBox())!;
        const chevronBox = (await chevron.boundingBox())!;
        expect(chevronBox.x + chevronBox.width / 2).toBeCloseTo(
          iconBox.x + iconBox.width / 2
        );
        expect(chevronBox.y - iconBox.y - iconBox.height).toBeCloseTo(1);
      };
      if (info.project.name === 'desktop') {
        await expect(bold).toBeVisible();
        await expect(format).toHaveCount(0);
        const viewport = page.viewportSize()!;
        await page.setViewportSize({ ...viewport, width: 1060 });
        await expect(
          tools
            .getByRole('button', {
              name: 'Alignment and direction',
              exact: true,
            })
            .locator('[data-action-group-chevron]')
        ).toBeVisible();
        await expect(bold).toBeVisible();
        await expect(format).toHaveCount(0);
        await page.setViewportSize({ ...viewport, width: 610 });
        await expect(bold).toHaveCount(0);
        await expect(format).toBeVisible();
        await expectCenteredChevron();
        await expect(
          tools.getByRole('button', { name: 'Undo', exact: true })
        ).toBeVisible();
        await format.hover();
        await expect(
          page.getByRole('tooltip', { name: 'Format text' })
        ).toBeVisible();
        await format.press('Enter');
        const group = page.getByRole('dialog', {
          name: 'Format text',
          exact: true,
        });
        await expect(
          group.getByRole('button', { name: 'Bold', exact: true })
        ).toBeVisible();
        await expect(
          group.getByRole('button', { name: 'Link', exact: true })
        ).toHaveCount(0);
        await expect(
          tools.getByRole('button', { name: 'Link', exact: true })
        ).toBeVisible();
        await expect(group.locator('[data-part="arrow"]')).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(format).toBeFocused();
        await page.setViewportSize(viewport);
        await expect(bold).toBeVisible();
      } else {
        await expect(format).toHaveCSS('width', '28px');
        await expectCenteredChevron();
        expect((await tools.boundingBox())!.height).toBeLessThanOrEqual(36);
        await format.click();
        const formatMenu = page.getByRole('dialog', {
          name: 'Format text',
          exact: true,
        });
        await expect(formatMenu).toBeVisible();
        await tools
          .getByRole('button', { name: 'More document tools' })
          .click();
        await expect(formatMenu).toBeHidden();
        await expect(
          page.getByRole('dialog', { name: 'More document tools', exact: true })
        ).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(
          tools.getByRole('button', { name: 'More document tools' })
        ).toBeVisible();
      }
      await writing.fill('My private reflection');
      await writing.press('Control+A');
      await documentAction(page, 'Format text', 'Bold');
      await expect(
        page.getByText('Save failed. Your draft is still open.')
      ).toBeVisible();
      await expect(writing.locator('strong')).toHaveText(
        'My private reflection'
      );
      await writing.press('Control+A');
      await documentAction(page, undefined, 'Link');
      await page.getByRole('tab', { name: 'Web address' }).click();
      await page
        .getByRole('textbox', { name: 'Link URL' })
        .fill('https://example.test/study');
      await page.getByRole('button', { name: 'Apply link' }).click();
      await documentAction(
        page,
        'Alignment and direction',
        'Right to left',
        'Direction'
      );
      await page.getByRole('button', { name: 'Retry save' }).click();
      await expect(page.getByText('Saved', { exact: true })).toBeVisible();
      expect(saved.content.content?.[0].content?.[0].marks).toContainEqual({
        type: 'bold',
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(writing).toBeVisible({ timeout: 30_000 });
      await expect(writing.locator('strong')).toHaveText(
        'My private reflection'
      );
      await expect(writing.locator('a')).toHaveAttribute(
        'href',
        'https://example.test/study'
      );
      await expect(writing.locator('p')).toHaveAttribute('dir', 'rtl');

      changeOnOtherDevice('Note from my other device');
      await writing.fill('My local draft');
      await expect(
        page.getByText('A newer version has been saved.')
      ).toBeVisible();
      await page.getByRole('button', { name: 'Review saved version' }).click();
      await expect(page.getByText('Note from my other device')).toBeVisible();
      changeOnOtherDevice('A second change from my other device');
      const resolve = page.getByRole('button', {
        name: 'Keep my draft',
      });
      await resolve.click();
      await expect(
        page.getByText('A newer version has been saved.')
      ).toBeVisible();
      await expect(writing).toContainText('My local draft');
      await page.getByRole('button', { name: 'Review saved version' }).click();
      await expect(
        page.getByText('A second change from my other device')
      ).toBeVisible();
      const capture = info.outputPath(`suhuf-document-conflict-${mode}.png`);
      await page.screenshot({ path: capture });
      await info.attach('Suhuf document conflict', {
        path: capture,
        contentType: 'image/png',
      });
      await resolve.click();
      await expect(page.getByText('Saved', { exact: true })).toBeVisible();
      await writing.fill('Beta line');
      await writing.press('Control+End');
      await writing.press('Enter');
      await page.keyboard.insertText('ملاحظات الدراسة');
      await expect(page.locator('[data-document-line-number]')).toHaveText([
        '1',
        '2',
      ]);
      await expect(page.locator('[data-document-row-shade]')).toHaveCount(1);
      await expect(page.getByText(/^Ln 2, Col /)).toBeVisible();
      await documentAction(page, 'View', 'Alternate row shading');
      await expect(page.locator('[data-document-row-shade]')).toHaveCount(0);
      await documentAction(page, 'View', 'Alternate row shading');
      await expect(page.locator('[data-document-line-number]')).toHaveCount(2);
      await documentAction(page, 'Search', 'Find and replace');
      await page.getByRole('textbox', { name: 'Find text' }).fill('Beta');
      await page.getByRole('textbox', { name: 'Replace with' }).fill('Study');
      await page.getByRole('button', { name: 'Replace all' }).click();
      await expect(writing).toContainText('Study line');
      await page.getByRole('button', { name: 'Close search' }).click();
      await writing.getByText('Study line', { exact: true }).click();
      await writing
        .getByText('Study line', { exact: true })
        .evaluate((line) => {
          const selection = window.getSelection()!;
          selection.selectAllChildren(line);
        });
      await expect(
        page.getByRole('dialog', { name: 'Passage connections' })
      ).toBeHidden();
      await documentAction(page, 'Font family', 'Georgia');
      await documentAction(page, 'Font size', '20 px');
      await documentAction(page, 'Text color', 'Blue');
      await expect(
        writing.locator('[data-document-text-color="blue"]')
      ).toHaveText('Study line');
      await expect(
        writing.locator('[data-document-text-color="blue"]')
      ).toHaveCSS(
        'color',
        mode === 'dark' ? 'rgb(147, 197, 253)' : 'rgb(29, 78, 216)'
      );
      await documentAction(page, 'Text size', 'Increase font size');
      await expect(
        writing.locator('span[style*="font-size: 22px"]')
      ).toHaveText('Study line');
      await documentAction(page, 'Text size', 'Decrease font size');
      await expect(
        writing.locator('span[style*="font-size: 20px"]')
      ).toHaveText('Study line');
      await documentAction(page, 'Paragraph style', 'Heading 2');
      await expect(writing.locator('h2')).toHaveText('Study line');
      await expect(page.getByText('Saved', { exact: true })).toBeVisible();
      await documentAction(page, 'Search', 'Go to line');
      await page.getByRole('spinbutton', { name: 'Go to line' }).fill('1');
      await page.getByRole('button', { name: 'Go', exact: true }).click();
      await expect(page.getByText(/^Ln 1, Col 1$/)).toBeVisible();
      const download = page.waitForEvent('download');
      await documentAction(page, 'Export', 'Plain text (.txt)');
      const exported = await download;
      expect(exported.suggestedFilename()).toBe('Reflection.txt');
      expect(readFileSync((await exported.path())!, 'utf8')).toContain(
        'ملاحظات الدراسة'
      );
      await documentAction(page, 'Export', 'Save as PDF');
      const preview = page.locator('iframe[title="Document print preview"]');
      await expect(preview).toBeAttached();
      await expect(
        preview.contentFrame().locator('[data-document-text-color="blue"]')
      ).toHaveText('Study line');
      await expect(preview.contentFrame().locator('main')).toContainText(
        'ملاحظات الدراسة'
      );
      if (info.project.name === 'desktop' && mode === 'light') {
        const pdf = await page.context().newPage();
        try {
          await pdf.setContent((await preview.getAttribute('srcdoc'))!);
          await pdf.pdf({
            path: info.outputPath('suhuf-export.pdf'),
            preferCSSPageSize: true,
            printBackground: true,
          });
        } finally {
          await pdf.close();
        }
      }
      await writing.click();
      await writing.press('Control+A');
      await writing.press('Backspace');
      await page.keyboard.insertText('Line');
      for (let index = 1; index < 20; index++) {
        await writing.press('Enter');
        await page.keyboard.insertText('Line');
      }
      await writing.press('Control+A');
      await documentAction(page, 'Font size', '48 px');
      const numbers = page.locator('[data-document-line-number]');
      await expect(numbers).toHaveCount(20);
      await expect(numbers.nth(9)).toHaveCSS('font-size', '38.4px');
      await expect
        .poll(() =>
          numbers.evaluateAll((elements) =>
            elements.every((element, index) => {
              const range = document.createRange();
              range.selectNodeContents(element);
              const rects = range.getClientRects();
              const bounds = element.getBoundingClientRect();
              const next = elements[index + 1]?.getBoundingClientRect();
              return (
                rects.length === 1 &&
                rects[0].left >= bounds.left &&
                rects[0].right <= bounds.right &&
                (!next || rects[0].bottom <= next.top)
              );
            })
          )
        )
        .toBe(true);
      await writing.press('Control+Home');
      await reviewScreenshot(page, `suhuf-document-large-numbers-${mode}.png`);
    });

    test('Suhuf restores the actions for an open document in a nested folder', async ({
      page,
    }) => {
      const id = 'document-notes';
      const path = `/suhuf/${id}`;
      const file = {
        _id: 'study-note',
        name: 'Notes',
        type: 'file',
        fileFormat: 'document' as const,
      };
      const tabId = fileTabId(file._id);
      const config: SuhufConfig = {
        layout: { leftTab: 'files', isLeftTabOpen: true, sidebarWidth: 230 },
        fileTreeFolders: { study: false, week: false },
        panels: [
          {
            direction: 'left',
            active: true,
            fileType: 'user',
            activeTabId: tabId,
            tabs: [
              {
                id: tabId,
                fileType: 'user',
                source: file._id,
                name: file.name,
              },
              {
                id: fileTabId('other-note'),
                fileType: 'user',
                source: 'other-note',
                name: 'Other notes',
              },
            ],
          },
        ],
      };
      const folders = {
        'my-files': [
          { _id: 'study', name: 'Study notes', type: 'folder' },
          {
            _id: 'other-note',
            name: 'Other notes',
            type: 'file',
            fileFormat: 'document',
          },
        ],
        'my-files/Study notes': [
          { _id: 'week', name: 'Week one', type: 'folder' },
        ],
        'my-files/Study notes/Week one': [file],
      };
      await mockAccount(page, {
        [path]: { _id: id, title: 'Study notes', config },
        '/resources/other-note': {
          path: 'my-files/Other notes',
          fileFormat: 'document',
        },
        [`/resources/${file._id}`]: {
          path: 'my-files/Study notes/Week one/Notes',
        },
      });
      await page.route(/^http:\/\/localhost:4005\/resources\?/, (route) => {
        const path =
          new URL(route.request().url()).searchParams.get('path') ?? 'my-files';
        return route.fulfill({
          json: folders[path as keyof typeof folders] ?? [],
        });
      });
      await page.route(
        'http://localhost:4005/resources/{study-note,other-note}/content',
        (route) =>
          route.fulfill({
            json: {
              schemaVersion: 1,
              revision: 0,
              content: {
                type: 'doc',
                content: [
                  {
                    type: 'paragraph',
                    attrs: { id: '00000000-0000-4000-8000-000000000001' },
                  },
                ],
              },
            },
          })
      );
      await page.route(`http://localhost:4005${path}/config`, (route) => {
        const patch = route.request().postDataJSON();
        if (patch.fileTreeFolders)
          Object.assign(config.fileTreeFolders!, patch.fileTreeFolders);
        if (patch.panels) config.panels = patch.panels;
        if (patch.layout) Object.assign(config.layout!, patch.layout);
        return route.fulfill({
          json: { _id: id, title: 'Study notes', config },
        });
      });
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const sidebar = page.getByRole('region', { name: 'My Files sidebar' });
      await expect(
        sidebar.getByRole('button', { name: file.name, exact: true })
      ).toHaveAttribute('aria-current', 'true', { timeout: 15_000 });
      await sidebar.getByRole('button', { name: 'More file actions' }).click();
      const actions = page.getByRole('dialog', { name: 'More file actions' });
      await actions
        .getByRole('button', { name: 'Rename', exact: true })
        .click();
      const rename = page.getByRole('dialog', { name: 'Rename', exact: true });
      await expect(
        rename.getByRole('textbox', { name: 'File name' })
      ).toHaveValue('Notes');
      await expect(rename.getByText('.txt', { exact: true })).toHaveCount(0);
      await rename.getByRole('button', { name: 'Cancel' }).click();
      await sidebar
        .getByRole('button', { name: 'My Files', exact: true })
        .click();
      await sidebar
        .getByRole('button', { name: 'Collapse Study notes' })
        .click();
      const pane = page.getByRole('region', { name: 'Left pane', exact: true });
      await selectSuhufTab(page, pane, 'Other notes');
      await expect(
        sidebar.getByRole('button', { name: 'Other notes', exact: true })
      ).toHaveAttribute('aria-current', 'true');
      await selectSuhufTab(page, pane, file.name);
      await expect(
        sidebar.getByRole('button', { name: file.name, exact: true })
      ).toHaveAttribute('aria-current', 'true');
      await expect(
        sidebar.getByRole('button', { name: file.name, exact: true })
      ).toBeInViewport();
      await expect(
        sidebar.getByRole('button', { name: 'Collapse Study notes' })
      ).toBeVisible();
    });

    test('Suhuf moves My Files actions into overflow and uses the selected folder', async ({
      page,
    }, info) => {
      test.setTimeout(90_000);
      const workspacePath = '/suhuf/file-actions';
      const config: SuhufConfig = {
        layout: { leftTab: 'files', isLeftTabOpen: true, sidebarWidth: 256 },
        panels: [{ active: true, direction: 'left', fileType: 'none' }],
      };
      const workspace = {
        _id: 'file-actions',
        title: 'File actions',
        config,
        unavailableFileIds: [] as string[],
      };
      const folders = [{ _id: 'study', name: 'Study notes', type: 'folder' }];
      const documents: {
        _id: string;
        name: string;
        type: string;
        fileFormat?: 'document';
      }[] = [];
      const lessons: typeof documents = [];
      const nestedFolder = { _id: 'archive', name: 'Archive', type: 'folder' };
      const nestedFile = {
        _id: 'nested-note',
        name: 'Nested note.txt',
        type: 'file',
      };
      const extraFiles = [1, 2, 3].map((index) => ({
        _id: `extra-${index}`,
        name: `Note ${index}.txt`,
        type: 'file',
      }));
      const blankDocument: NativeDocument = {
        schemaVersion: 1,
        revision: 0,
        content: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              attrs: { id: '3e497128-bfb2-46fb-915e-12efcb564ab1' },
            },
          ],
        },
      };
      const contentById = new Map<string, NativeDocument>();
      let copies = 0;
      let folderTrashed = false;
      let attempts = 0;
      await mockAccount(page, {
        [workspacePath]: workspace,
        '/resources/overview': { pinned: [], quickAccess: [] },
        [`/resources/${nestedFile._id}`]: {
          path: 'my-files/Lessons/Archive/Nested note.txt',
        },
        ...Object.fromEntries(
          extraFiles.map(({ _id, name }) => [
            `/resources/${_id}`,
            { path: `my-files/Study notes/${name}` },
          ])
        ),
      });
      await page.route(
        'http://localhost:4005/resources/{reflection,copy}',
        (route) => {
          const id = route.request().url().split('/').at(-1);
          const entry =
            documents.find(({ _id }) => _id === id) ??
            lessons.find(({ _id }) => _id === id);
          return entry
            ? route.fulfill({
                json: {
                  fileFormat: entry.fileFormat,
                  path: `my-files/${documents.includes(entry) ? 'Study notes' : 'Lessons'}/${entry.name}`,
                },
              })
            : route.fulfill({ status: 404, json: {} });
        }
      );
      await page.route(
        'http://localhost:4005/resources/{reflection,copy}/content',
        (route) => {
          const id = new URL(route.request().url()).pathname.split('/')[2];
          if (route.request().method() === 'GET')
            return route.fulfill({
              json: contentById.get(id) ?? blankDocument,
            });
          const draft = documentSaveSchema.parse(
            route.request().postDataJSON()
          );
          const saved = { ...draft, revision: draft.revision + 1 };
          contentById.set(id, saved);
          return route.fulfill({ json: saved });
        }
      );
      await page.route(
        `http://localhost:4005${workspacePath}/config`,
        (route) => {
          const patch: SuhufConfig = route.request().postDataJSON();
          Object.assign(config.layout!, patch.layout);
          if (patch.panels) config.panels = patch.panels;
          if (patch.fileTreeFolders)
            Object.assign(
              (config.fileTreeFolders ??= {}),
              patch.fileTreeFolders
            );
          return route.fulfill({ json: workspace });
        }
      );
      await page.route(
        /^http:\/\/localhost:4005\/resources(?:\?|$)/,
        (route) => {
          const request = route.request();
          if (request.method() === 'GET') {
            const path = new URL(request.url()).searchParams.get('path');
            return route.fulfill({
              json:
                path === 'my-files/Study notes'
                  ? documents
                  : path === 'my-files/Lessons'
                    ? folderTrashed
                      ? []
                      : [...lessons, nestedFolder]
                    : path === 'my-files/Lessons/Archive'
                      ? folderTrashed
                        ? []
                        : [nestedFile]
                      : folders,
            });
          }
          const payload = request.postDataJSON();
          if (payload.type === 'file') {
            expect(payload).toEqual({
              name: 'Reflection',
              type: 'file',
              path: 'my-files/Study%20notes',
              fileFormat: 'document',
            });
            if (++attempts === 1)
              return route.fulfill({
                status: 409,
                json: {
                  message:
                    'An item with this name already exists in this folder',
                },
              });
            const document = {
              _id: 'reflection',
              name: 'Reflection',
              type: 'file',
              fileFormat: 'document' as const,
            };
            documents.push(document);
            return route.fulfill({ status: 201, json: document });
          }
          expect(payload).toEqual({
            name: 'Lessons',
            type: 'folder',
            path: 'my-files',
          });
          const folder = { _id: 'lessons', name: 'Lessons', type: 'folder' };
          folders.push(folder);
          return route.fulfill({ status: 201, json: folder });
        }
      );
      await page.route(
        'http://localhost:4005/resources/reflection/rename',
        (route) => {
          expect(route.request().postDataJSON()).toEqual({
            id: 'reflection',
            name: 'Study reflection',
          });
          documents[0].name = 'Study reflection';
          return route.fulfill({ json: { message: 'Renamed successfully' } });
        }
      );
      await page.route(
        'http://localhost:4005/resources/reflection/{copy,move,trash}',
        (route) => {
          const action = route.request().url().split('/').at(-1);
          if (action === 'trash') {
            expect(route.request().method()).toBe('PATCH');
            workspace.unavailableFileIds = ['reflection'];
            lessons.splice(
              lessons.findIndex(({ _id }) => _id === 'reflection'),
              1
            );
          } else {
            expect(route.request().method()).toBe(
              action === 'copy' ? 'POST' : 'PATCH'
            );
            expect(route.request().postDataJSON()).toEqual({
              destinationPath: 'my-files/Lessons',
            });
            if (action === 'copy') {
              const source = [...documents, ...lessons].find(
                ({ _id }) => _id === 'reflection'
              )!;
              copies++;
              const copiedResource = {
                ...source,
                _id: copies === 1 ? 'copy' : 'limit-copy',
                name:
                  copies === 1
                    ? 'Study reflection copy'
                    : 'Study reflection extra copy',
              };
              lessons.push(copiedResource);
              contentById.set(
                copiedResource._id,
                contentById.get('reflection') ?? blankDocument
              );
              return route.fulfill({ json: { copiedResource } });
            }
            lessons.push(documents.shift()!);
          }
          return route.fulfill({ json: {} });
        }
      );
      await page.route(
        'http://localhost:4005/resources/lessons/trash',
        (route) => {
          expect(route.request().method()).toBe('PATCH');
          folderTrashed = true;
          folders.splice(
            folders.findIndex(({ _id }) => _id === 'lessons'),
            1
          );
          workspace.unavailableFileIds = [
            'reflection',
            'copy',
            'limit-copy',
            nestedFile._id,
          ];
          return route.fulfill({ json: {} });
        }
      );
      await page.goto(workspacePath, { waitUntil: 'domcontentloaded' });
      const desktop = info.project.name === 'desktop';
      const files = page.getByRole('region', { name: 'My Files sidebar' });
      const root = files.getByRole('button', { name: 'My Files', exact: true });
      const toolbar = files.getByRole('group', { name: 'My Files actions' });
      const more = toolbar.getByRole('button', { name: 'More file actions' });
      const popover = page.getByRole('dialog', { name: 'More file actions' });
      const resize = page.getByRole('separator', { name: 'Resize sidebar' });
      const newFile = toolbar.getByRole('button', {
        name: 'New file',
        exact: true,
      });
      const newFolder = toolbar.getByRole('button', {
        name: 'New folder',
        exact: true,
      });
      const refresh = toolbar.getByRole('button', { name: 'Refresh My Files' });
      const search = toolbar.getByRole('button', { name: 'Search My Files' });
      const idleIcon =
        mode === 'light' ? 'rgb(97, 97, 97)' : 'rgb(134, 134, 134)';
      await expect(root).toHaveAttribute('aria-current', 'location');
      if (desktop) {
        await expect(newFile).toBeVisible();
        await expect(newFolder).toBeVisible();
        await expect(refresh).toBeVisible();
        const searchBox = (await search.boundingBox())!;
        const newFileBox = (await newFile.boundingBox())!;
        expect(searchBox.x + searchBox.width).toBeLessThanOrEqual(newFileBox.x);
        await expect(refresh.locator('svg')).toHaveCSS('color', idleIcon);
        await expect(newFile.locator('svg')).toHaveCSS('color', idleIcon);
        await expect(newFolder.locator('svg')).toHaveCSS('color', idleIcon);
        await newFolder.hover();
        await expect(newFolder).toHaveCSS(
          'background-color',
          mode === 'light' ? 'rgb(215, 214, 214)' : 'rgb(59, 59, 59)'
        );
        await expect(more).toHaveCount(0);
      }
      const folder = files.getByRole('button', {
        name: 'Study notes',
        exact: true,
      });
      await folder.click();
      await expect(folder).toHaveAttribute('aria-current', 'location');
      if (desktop) {
        await expect(newFile).toBeVisible();
        await expect(newFolder).toBeVisible();
        await expect(refresh).toBeVisible();
        await expect(more).toBeVisible();
        let width = 256;
        for (let step = 0; step < 4; step++) {
          width -= 16;
          await resize.press('ArrowLeft');
          await expect(resize).toHaveAttribute('aria-valuenow', String(width));
        }
        await expect(
          files.getByRole('button', { name: 'Search My Files', exact: true })
        ).toBeVisible();
        await expect(more).toBeVisible();
        await expect(newFolder).toHaveCount(0);
      }
      await resize.press('Home');
      await expect(resize).toHaveAttribute('aria-valuenow', '96');
      await expect(newFile).toHaveCount(0);
      await expect(newFolder).toHaveCount(0);
      await expect(refresh).toHaveCount(0);
      await expect(more.locator('[data-action-group-chevron]')).toHaveCount(0);
      await expect(more.locator('svg')).toHaveCSS('color', idleIcon);
      await more.press('Enter');
      await expect(popover).toBeVisible();
      for (const name of [
        'New file',
        'New folder',
        'Refresh My Files',
        'Rename',
        'Pin folder',
        'Copy',
        'Move to folder',
        'Move to Trash',
      ]) {
        await expect(
          popover.getByRole('button', { name, exact: true }).locator('svg')
        ).toBeVisible();
      }
      const renameIcon = popover
        .getByRole('button', { name: 'Rename', exact: true })
        .locator('svg');
      await expect(renameIcon).toHaveCSS('color', idleIcon);
      const overflowScreenshot = info.outputPath('my-files-overflow.png');
      await popover.screenshot({ path: overflowScreenshot });
      await info.attach('my-files-overflow', {
        path: overflowScreenshot,
        contentType: 'image/png',
      });
      await page.keyboard.press('Escape');
      await expect(more).toBeFocused();
      await expect(more).toHaveCSS('outline-style', 'solid');
      if (desktop) await more.click();
      else await more.tap();
      await expect(popover).toBeVisible();
      if (desktop) await more.click();
      else await more.tap();
      await expect(popover).toBeHidden();
      await expect(more).toBeFocused();
      await expect(more).not.toHaveCSS('outline-style', 'solid');
      await more.click();
      await popover
        .getByRole('button', { name: 'New file', exact: true })
        .click();
      const createFile = page.getByRole('dialog', { name: 'New file' });
      const newFileName = createFile.getByRole('textbox', {
        name: 'File name',
      });
      const inputBackground =
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)';
      await expect(newFileName).toHaveCSS('background-color', inputBackground);
      await expect(createFile.getByText('.txt', { exact: true })).toHaveCount(
        0
      );
      await newFileName.fill('Reflection');
      await createFile.getByRole('button', { name: 'Create' }).click();
      await expect(createFile.getByRole('alert')).toHaveText(
        'An item with this name already exists in this folder'
      );
      await createFile.getByRole('button', { name: 'Create' }).click();
      await expect(createFile).toBeHidden();
      await expect(
        files.getByRole('button', { name: 'Reflection', exact: true })
      ).toHaveAttribute('aria-current', 'true');
      await expect(
        page.getByRole('tab', { name: 'Reflection', exact: true })
      ).toHaveAttribute('aria-selected', 'true');
      await expect
        .poll(() =>
          config.panels?.some(({ source }) => source === 'reflection')
        )
        .toBe(true);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(
        files.getByRole('button', { name: 'Reflection', exact: true })
      ).toHaveAttribute('aria-current', 'true', { timeout: 15_000 });
      await expect(more).toBeVisible();
      await more.click();
      await expect(
        popover.getByRole('button', { name: 'Pin folder' })
      ).toHaveCount(0);
      for (const name of [
        'Rename',
        'Copy',
        'Move to folder',
        'Move to Trash',
      ]) {
        await expect(
          popover.getByRole('button', { name, exact: true })
        ).toBeVisible();
      }
      await popover.getByRole('button', { name: 'Rename' }).click();
      const rename = page.getByRole('dialog', { name: 'Rename' });
      const fileName = rename.getByRole('textbox', { name: 'File name' });
      await expect(fileName).toHaveValue('Reflection');
      await expect(fileName).toHaveCSS('background-color', inputBackground);
      await fileName.fill('Study reflection');
      await rename.getByRole('button', { name: 'Rename' }).click();
      await expect(
        files.getByRole('button', { name: 'Study reflection', exact: true })
      ).toBeVisible();
      await expect(rename).toBeHidden();
      await expect(
        page.getByRole('tab', { name: 'Study reflection', exact: true })
      ).toBeVisible();

      // Another Explorer session can update the server without updating this tree's cache.
      folders.push({
        _id: 'external-folder',
        name: 'Explorer folder',
        type: 'folder',
      });
      documents.push({
        _id: 'external-file',
        name: 'Explorer note.txt',
        type: 'file',
      });
      const externalFolder = files.getByRole('button', {
        name: 'Explorer folder',
        exact: true,
      });
      const externalFile = files.getByRole('button', {
        name: 'Explorer note.txt',
        exact: true,
      });
      await expect(externalFolder).toHaveCount(0);
      await expect(externalFile).toHaveCount(0);
      await more.click();
      await popover.getByRole('button', { name: 'Refresh My Files' }).click();
      await expect(externalFolder).toBeVisible();
      await expect(externalFile).toBeVisible();
      await expect(
        files.getByRole('button', { name: 'Study reflection', exact: true })
      ).toHaveAttribute('aria-current', 'true');
      await expect(
        page.getByRole('tab', { name: 'Study reflection', exact: true })
      ).toHaveAttribute('aria-selected', 'true');

      const scroll = files.locator('[data-scroll-fade]');
      const bounds = (await scroll.boundingBox())!;
      await scroll.click({ position: { x: 10, y: bounds.height - 20 } });
      await expect(root).toHaveAttribute('aria-current', 'location');
      await more.click();
      await expect(popover.getByRole('button', { name: 'Rename' })).toHaveCount(
        0
      );
      await popover.getByRole('button', { name: 'New folder' }).click();
      const createFolder = page.getByRole('dialog', { name: 'New folder' });
      const newFolderName = createFolder.getByRole('textbox', {
        name: 'Folder name',
      });
      await expect(newFolderName).toHaveCSS(
        'background-color',
        inputBackground
      );
      await newFolderName.fill('Lessons');
      await expect(newFolderName).toHaveCSS(
        'border-top-color',
        'rgb(39, 166, 159)'
      );
      const folderScreenshot = info.outputPath('suhuf-new-folder.png');
      await createFolder.screenshot({ path: folderScreenshot });
      await info.attach('suhuf-new-folder', {
        path: folderScreenshot,
        contentType: 'image/png',
      });
      await createFolder.getByRole('button', { name: 'Create' }).click();
      await expect(
        files.getByRole('button', { name: 'Lessons', exact: true })
      ).toHaveAttribute('aria-current', 'location');

      if (desktop && mode === 'light') {
        const note = files.getByRole('button', {
          name: 'Study reflection',
          exact: true,
        });
        const originalTab = page.getByRole('tab', {
          name: 'Study reflection',
          exact: true,
        });
        await note.click();
        const editor = page.getByRole('textbox', { name: 'Document text' });
        await editor.fill('Keep this note when I move it.');
        await expect(page.getByText('Saved', { exact: true })).toBeVisible();
        documents.push(...extraFiles);
        for (const action of ['Copy', 'Move to folder'] as const) {
          await expect(note).toHaveAttribute('aria-current', 'true');
          await expect(originalTab).toHaveAttribute('aria-selected', 'true');
          await more.click();
          await popover
            .getByRole('button', { name: action, exact: true })
            .click();
          const transfer = page.getByRole('dialog', { name: action });
          await transfer
            .getByRole('button', { name: 'Lessons', exact: true })
            .click();
          await transfer
            .getByRole('button', {
              name: action === 'Copy' ? 'Copy' : 'Move',
              exact: true,
            })
            .click();
          await expect(transfer).toBeHidden({ timeout: 15_000 });
          if (action === 'Copy') {
            await expect(
              page.getByRole('tab', {
                name: 'Study reflection copy',
                exact: true,
              })
            ).toHaveAttribute('aria-selected', 'true');
            await expect(editor).toHaveText('Keep this note when I move it.');
            await note.click();
          }
        }
        await expect(
          page.getByRole('tab', { name: 'Study reflection', exact: true })
        ).toHaveAttribute('aria-selected', 'true');
        await expect(editor).toHaveText('Keep this note when I move it.');
        await expect(
          files.getByRole('button', {
            name: 'Study reflection copy',
            exact: true,
          })
        ).toBeVisible();
        for (const file of extraFiles) {
          await files
            .getByRole('button', { name: file.name, exact: true })
            .click();
        }
        await note.click();
        await more.click();
        await popover
          .getByRole('button', { name: 'Copy', exact: true })
          .click();
        const copyAtLimit = page.getByRole('dialog', { name: 'Copy' });
        await copyAtLimit
          .getByRole('button', { name: 'Copy', exact: true })
          .click();
        await expect(copyAtLimit).toBeHidden();
        await expect(
          files.getByRole('button', {
            name: 'Study reflection extra copy',
            exact: true,
          })
        ).toBeVisible();
        await expect(
          page.getByRole('tab', {
            name: 'Study reflection extra copy',
            exact: true,
          })
        ).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: 'Study reflection', exact: true })
        ).toHaveAttribute('aria-selected', 'true');
        await note.click();
        await more.click();
        await popover
          .getByRole('button', { name: 'Move to Trash', exact: true })
          .click();
        const trash = page.getByRole('dialog', { name: 'Move to Trash' });
        await trash.getByRole('button', { name: 'Move to Trash' }).click();
        await expect(note).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: 'Study reflection', exact: true })
        ).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: 'Study reflection copy', exact: true })
        ).toBeVisible();
        await expect(root).not.toHaveAttribute('aria-current', 'location');
        await expect(
          files.getByRole('button', {
            name: 'Study reflection copy',
            exact: true,
          })
        ).toHaveAttribute('aria-current', 'true');

        await files
          .getByRole('button', { name: 'Archive', exact: true })
          .click();
        await files
          .getByRole('button', { name: nestedFile.name, exact: true })
          .click();
        await expect(
          page.getByRole('tab', { name: nestedFile.name, exact: true })
        ).toHaveAttribute('aria-selected', 'true');
        await files
          .getByRole('button', { name: 'Lessons', exact: true })
          .click();
        await more.click();
        await popover
          .getByRole('button', { name: 'Move to Trash', exact: true })
          .click();
        await page
          .getByRole('dialog', { name: 'Move to Trash' })
          .getByRole('button', { name: 'Move to Trash' })
          .click();
        await expect(
          files.getByRole('button', { name: 'Lessons', exact: true })
        ).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: nestedFile.name, exact: true })
        ).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: 'Study reflection copy', exact: true })
        ).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: extraFiles[0].name, exact: true })
        ).toBeVisible();
      }
    });

    test('Suhuf separates Library and My Files in the sidebar and welcome page', async ({
      page,
    }, testInfo) => {
      test.setTimeout(120_000);
      const config: SuhufConfig = {
        layout: { leftTab: 'explorer', isLeftTabOpen: true },
        panels: [{ active: true, direction: 'left', fileType: 'none' }],
      };
      const workspace = { _id: 'sidebar-test', title: 'Sidebar test', config };
      await mockAccount(page, {
        '/suhuf/sidebar-test': workspace,
        '/books/quran-structure': {},
        '/books': [
          { uuid: 'sahih', label: 'Sample Quran translation' },
          { uuid: 'bukhari', label: 'Sahih al-Bukhari' },
          { uuid: 'muslim', label: 'Sahih Muslim' },
        ],
        '/books/sahih': {
          data: [
            {
              _id: 'ayah',
              uuid: 1,
              surahId: 'surah',
              surahStart: true,
              ayahNumber: 1,
              content: { text: 'In the name of Allah.' },
            },
          ],
          hasNext: false,
        },
        '/books/surahs': [{ _id: 'surah', name: 'Al-Fatihah' }],
        '/books/juz': [],
        '/resources': [{ name: 'Study notes', type: 'folder', empty: true }],
      });
      await page.route(
        'http://localhost:4005/suhuf/sidebar-test/config',
        async (route) => {
          const patch: SuhufConfig = route.request().postDataJSON();
          if (patch.layout) Object.assign(config.layout!, patch.layout);
          if (patch.panels) config.panels = patch.panels;
          await route.fulfill({ json: workspace });
        }
      );
      await page.goto('/suhuf/sidebar-test');

      const rail = page.getByRole('navigation', { name: 'Suhuf sidebar' });
      const welcome = page.getByRole('region', { name: 'Suhuf welcome' });
      await expect(
        welcome.getByText(
          'Quickly search through your files, ayat, or notes to find what you need.'
        )
      ).toBeVisible();
      await expect(welcome.locator('img')).toHaveAttribute(
        'src',
        /^data:image\/svg\+xml/
      );
      const library = page.getByRole('region', { name: 'Library sidebar' });
      const files = page.getByRole('region', { name: 'My Files sidebar' });
      const folderButton = rail.getByRole('button', { name: 'My Files' });
      const libraryButton = rail.getByRole('button', { name: 'Library' });
      const highlight = (button: Locator) =>
        button.locator(':scope > span[aria-hidden="true"]');
      const mobile = testInfo.project.name === 'mobile';
      const selectedBackground =
        mode === 'light' ? 'rgb(215, 214, 214)' : 'rgb(59, 59, 59)';
      await expect(libraryButton).toHaveAttribute('aria-pressed', 'true');
      await expect(highlight(libraryButton)).toHaveCSS(
        'background-color',
        selectedBackground
      );
      for (const button of [
        libraryButton,
        folderButton,
        rail.getByRole('button', { name: 'Search' }),
      ]) {
        const square = highlight(button);
        await expect(square).toHaveCSS('width', mobile ? '32px' : '38px');
        await expect(square).toHaveCSS('height', mobile ? '32px' : '38px');
        const inset = await square.evaluate((element) => {
          const outer = element.closest('button')!.getBoundingClientRect();
          const inner = element.getBoundingClientRect();
          return [
            inner.left - outer.left,
            outer.right - inner.right,
            inner.top - outer.top,
            outer.bottom - inner.bottom,
          ];
        });
        expect(Math.min(...inset)).toBeGreaterThanOrEqual(3);
        expect(inset[0]).toBeCloseTo(inset[1]);
        expect(inset[2]).toBeCloseTo(inset[3]);
      }
      if (!mobile) {
        await folderButton.hover();
        await expect(highlight(folderButton)).toHaveCSS(
          'background-color',
          mode === 'light' ? 'rgb(222, 222, 222)' : 'rgb(41, 41, 41)'
        );
        await expect(folderButton).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
      }
      await expect(library.getByRole('button', { name: 'Books' })).toHaveCount(
        0
      );
      await expect(
        library.getByRole('button', { name: 'Sample Quran translation' })
      ).toBeVisible();
      const book = library.getByRole('button', {
        name: 'Sample Quran translation',
      });
      await expect(library.getByRole('heading', { name: 'Library' })).toHaveCSS(
        'font-size',
        '14px'
      );
      await expect(
        library
          .getByRole('heading', { name: 'Library' })
          .locator('[data-book-state]')
      ).toHaveCount(0);
      await expect(book.locator('[data-book-state]')).toHaveAttribute(
        'data-book-state',
        'closed'
      );
      await expect(book).toHaveCSS('min-height', '42px');
      await expect(book).toHaveCSS('column-gap', '8px');
      await expect(book.getByText('Sample Quran translation')).toHaveCSS(
        'font-size',
        '15px'
      );
      await expect(book.getByText('Sample Quran translation')).toHaveCSS(
        'text-overflow',
        'ellipsis'
      );
      await expect(book.locator('[data-book-state]')).toHaveCSS(
        'width',
        '20px'
      );
      const bookIconFrame = book.locator('[data-book-state]').locator('..');
      await expect(bookIconFrame).toHaveCSS('width', '30px');
      await expect(bookIconFrame).toHaveCSS('border-inline-start-width', '1px');
      await expect(book.locator('[data-book-state]')).toHaveCSS(
        'color',
        mode === 'light' ? 'rgb(97, 97, 97)' : 'rgb(134, 134, 134)'
      );
      await expect(library.locator('[data-scroll-fade]')).toHaveAttribute(
        'data-scroll-fade',
        ''
      );
      await expect(files).toHaveCount(0);
      await expect(folderButton.locator('svg path')).toHaveAttribute(
        'fill',
        'none'
      );

      await welcome.getByRole('button', { name: 'My Files' }).click();
      await expect(folderButton).toHaveAttribute('aria-pressed', 'true');
      await expect(highlight(folderButton)).toHaveCSS(
        'background-color',
        selectedBackground
      );
      await expect(library).toHaveCount(0);
      await expect(
        files
          .locator('[data-scroll-fade]')
          .getByRole('button', { name: 'My Files', exact: true })
      ).toHaveCount(0);
      await expect(files.getByRole('heading', { name: 'My Files' })).toHaveCSS(
        'font-size',
        '14px'
      );
      await expect(files.getByRole('heading', { name: 'My Files' })).toHaveCSS(
        'color',
        await folderButton.evaluate((button) => getComputedStyle(button).color)
      );
      await expect(
        files.getByText('Study notes', { exact: true })
      ).toBeVisible();
      if (testInfo.project.name === 'desktop') {
        const folderRow = files.getByTestId('resource-tree-node');
        await folderRow.hover();
        await expect(folderRow).toHaveCSS(
          'background-color',
          mode === 'light' ? 'rgb(222, 222, 222)' : 'rgb(41, 41, 41)'
        );
        await expect(folderRow.getByText('Study notes')).toHaveCSS(
          'color',
          mode === 'light' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
        );
      }
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      await expect
        .soft(rail)
        .toHaveScreenshot(`suhuf-sidebar-rail-${mode}.png`);
      await expect.soft(welcome).toHaveScreenshot(`suhuf-welcome-${mode}.png`);

      await folderButton.click();
      await expect(files).toHaveCount(0);
      await welcome.getByRole('button', { name: 'Library' }).click();
      await library
        .getByText('Sample Quran translation', { exact: true })
        .click();
      await expect(
        library.getByRole('button', { name: 'Sample Quran translation' })
      ).toHaveAttribute('aria-current', 'true');
      await expect(book.locator('[data-book-state]')).toHaveAttribute(
        'data-book-state',
        'open'
      );
      await expect(book.locator('[data-book-state]')).toHaveCSS(
        'color',
        mode === 'light' ? 'rgb(31, 31, 31)' : 'rgb(215, 215, 215)'
      );
      await expect(book).toHaveCSS('background-color', selectedBackground);
      await expect(bookIconFrame).toHaveCSS('border-inline-start-width', '2px');
      await expect(
        library
          .getByRole('button', { name: 'Sahih Muslim' })
          .locator('[data-book-state]')
      ).toHaveAttribute('data-book-state', 'closed');
      await page.mouse.move(0, 0);
      const libraryScreenshot = testInfo.outputPath('suhuf-library-books.png');
      await library.screenshot({ path: libraryScreenshot });
      await testInfo.attach('suhuf-library-books', {
        path: libraryScreenshot,
        contentType: 'image/png',
      });
      await expect(
        page.getByRole('region', { name: 'Book text' })
      ).toContainText(/In\s+the\s+name\s+of\s+Allah\./, { useInnerText: true });

      await page.route(
        'http://localhost:4005/resources?path=my-files/Study%20notes',
        (route) =>
          route.fulfill({
            json: [
              {
                _id: 'notes',
                name: 'Notes.txt',
                type: 'file',
              },
              {
                _id: 'outline',
                name: 'Outline.txt',
                type: 'file',
              },
            ],
          })
      );
      await page.route(
        'http://localhost:4005/resources/{notes,outline}',
        (route) =>
          route.fulfill({
            json: {
              fileFormat: 'document',
              path: `my-files/Study notes/${route.request().url().endsWith('/notes') ? 'Notes.txt' : 'Outline.txt'}`,
            },
          })
      );
      await page.route(
        'http://localhost:4005/resources/{notes,outline}/content',
        (route) =>
          route.fulfill({
            json: {
              schemaVersion: 1,
              revision: 0,
              content: {
                type: 'doc',
                content: [
                  {
                    type: 'paragraph',
                    attrs: { id: '00000000-0000-4000-8000-000000000001' },
                    content: [
                      {
                        type: 'text',
                        text: route.request().url().includes('/notes/')
                          ? 'Notes from today.'
                          : 'Study outline.',
                      },
                    ],
                  },
                ],
              },
            },
          })
      );
      await folderButton.click();
      await files
        .getByRole('button', { name: 'Study notes', exact: true })
        .press('Enter');
      const folderArrow = files
        .getByRole('button', { name: 'Collapse Study notes' })
        .locator('svg');
      const arrow = (await folderArrow.boundingBox())!;
      const branch = files
        .getByRole('button', { name: 'Notes.txt' })
        .locator('..');
      await expect
        .poll(async () => {
          const guideX = await branch.evaluate((element) => {
            const guide = getComputedStyle(element, '::before');
            return (
              element.getBoundingClientRect().left +
              parseFloat(guide.left) +
              parseFloat(guide.borderLeftWidth) / 2
            );
          });
          return Math.abs(guideX - (arrow.x + arrow.width / 2));
        })
        .toBeLessThan(1);
      await files
        .getByRole('button', { name: 'Notes.txt', exact: true })
        .click();
      await expect(
        page.getByRole('tab', { name: 'Notes.txt' })
      ).toHaveAttribute('aria-selected', 'true');
      await expect(
        files.getByRole('button', { name: 'Notes.txt' })
      ).toHaveAttribute('aria-current', 'true');
      await expect(files.getByRole('button', { name: 'Notes.txt' })).toHaveCSS(
        'background-color',
        mode === 'light' ? 'rgb(215, 214, 214)' : 'rgb(59, 59, 59)'
      );
      await expect(page.getByText('Notes from today.')).toBeVisible({
        timeout: 15_000,
      });
      await files
        .getByRole('button', { name: 'Outline.txt', exact: true })
        .click();
      await expect(page.getByText('Study outline.')).toBeVisible();
      await expect(
        page.getByRole('tab', { name: 'Outline.txt' })
      ).toBeInViewport({ ratio: 1 });
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      await reviewScreenshot(
        page,
        `suhuf-personal-files-${mode}.png`,
        fileURLToPath(new URL('./suhuf-editor-font.css', import.meta.url))
      );
      const leftPane = page.getByRole('region', {
        name: 'Left pane',
        exact: true,
      });
      const sidebarResize = page.getByRole('separator', {
        name: 'Resize sidebar',
      });
      const resizeBox = (await sidebarResize.boundingBox())!;
      expect(resizeBox.width).toBe(6);
      const frameBox = (await page
        .locator('[data-window-frame]')
        .boundingBox())!;
      const openPaneBox = (await leftPane.boundingBox())!;
      expect(openPaneBox.x).toBeCloseTo(resizeBox.x + resizeBox.width);
      expect(
        frameBox.x + frameBox.width - openPaneBox.x - openPaneBox.width
      ).toBeCloseTo(resizeBox.width);
      await folderButton.click();
      await expect(files).toHaveCount(0);
      const railBox = (await rail.boundingBox())!;
      const closedPaneBox = (await leftPane.boundingBox())!;
      expect(closedPaneBox.x - railBox.x - railBox.width).toBeCloseTo(
        resizeBox.width
      );
      expect(
        frameBox.x + frameBox.width - closedPaneBox.x - closedPaneBox.width
      ).toBeCloseTo(resizeBox.width);
      await folderButton.click();
      await expect(
        files.getByRole('button', { name: 'Outline.txt' })
      ).toHaveAttribute('aria-current', 'true');
      await selectSuhufTab(page, leftPane, 'Notes.txt');
      await expect(
        files.getByRole('button', { name: 'Notes.txt' })
      ).toHaveAttribute('aria-current', 'true');
      await expect(page.getByText('Notes from today.')).toBeVisible();
      await page.getByRole('button', { name: 'Close file' }).click();
      await expect(page.getByRole('tab', { name: 'Notes.txt' })).toHaveCount(0);
      await expect(
        page.getByRole('tab', { name: 'Outline.txt' })
      ).toBeVisible();
      await selectSuhufTab(page, leftPane, 'Sample Quran translation');
      await expect(files).toHaveCount(0);
      await expect(book).toHaveAttribute('aria-current', 'true');
      await selectSuhufTab(page, leftPane, 'Outline.txt');
      await expect(
        files.getByRole('button', { name: 'Outline.txt' })
      ).toHaveAttribute('aria-current', 'true');
      await folderButton.click();
      await selectSuhufTab(page, leftPane, 'Sample Quran translation');
      await expect(library).toHaveCount(0);
      await expect(files).toHaveCount(0);
      await expect(libraryButton).toHaveAttribute('data-current-section', '');
      await expect(libraryButton).toHaveAttribute('aria-pressed', 'false');
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();
      await expect(book).toHaveAttribute('aria-current', 'true');
      await expect(
        page.getByRole('region', { name: 'Book text' })
      ).toContainText(/In\s+the\s+name\s+of\s+Allah\./, { useInnerText: true });
      await expect(page).toHaveURL('/suhuf/sidebar-test');
    });

    test('Suhuf keeps its bottom border above the window tabs', async ({
      page,
    }) => {
      test.setTimeout(60_000);
      const config: SuhufConfig = {
        layout: {
          bottomTab: 'legacy-tab',
          connectionTabs: [
            { kind: 'book', source: 'sahih', name: 'Translation' },
            { kind: 'book', source: 'indopak', name: 'Quran' },
            { kind: 'book', source: 'ibn-kathir', name: 'Tafsir' },
          ],
        },
        panels: [{ active: true, direction: 'left', fileType: 'none' }],
      };
      const workspace = { _id: 'panel-test', title: 'Panel test', config };
      await mockAccount(page, {
        '/windows': [
          {
            _id: 'window',
            type: 'Suhuf',
            typeId: { _id: 'panel-test', title: 'Panel test' },
          },
        ],
        '/suhuf/panel-test': workspace,
        '/books': [
          { uuid: 'sahih', label: 'Translation' },
          { uuid: 'indopak', label: 'Quran' },
          { uuid: 'ibn-kathir', label: 'Tafsir' },
        ],
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
      });
      await page.route(
        'http://localhost:4005/suhuf/panel-test/config',
        async (route) => {
          const patch: SuhufConfig = route.request().postDataJSON();
          Object.assign(config.layout!, patch.layout);
          await route.fulfill({ json: workspace });
        }
      );
      await page.goto('/suhuf/panel-test');

      const header = page.getByRole('banner');
      const frame = page.locator('[data-window-frame]');
      const panelHeader = page.getByTestId('suhuf-bottom-panel-header');
      const tabs = page.getByRole('navigation', { name: 'Open windows' });
      await expect(panelHeader).toBeVisible();
      await expect(tabs).toBeVisible();
      await expect(panelHeader.locator('xpath=../..')).toHaveCSS(
        'margin-top',
        '6px'
      );

      // The workspace should also fit when its host header needs extra space.
      await header.evaluate((element) => {
        element.style.minHeight = '52px';
      });
      const expectNoFrameScroll = async () => {
        await expect
          .poll(() =>
            frame.evaluate(
              (element) => element.scrollHeight - element.clientHeight
            )
          )
          .toBeLessThanOrEqual(1);
        await expect(frame).toHaveJSProperty('scrollTop', 0);
      };
      await expectNoFrameScroll();
      await expect
        .poll(async () => {
          const panelBox = (await panelHeader.boundingBox())!;
          const tabsBox = (await tabs.boundingBox())!;
          return Math.abs(panelBox.y + panelBox.height - tabsBox.y);
        })
        .toBeLessThanOrEqual(1);
      await expect(panelHeader.locator('..')).toHaveCSS(
        'background-color',
        await panelHeader
          .getByRole('tab', { name: 'Translation' })
          .evaluate((element) => getComputedStyle(element).backgroundColor)
      );

      const bottomTabs = page.getByRole('tablist', {
        name: 'Bottom panel tabs',
      });
      const debug = bottomTabs.getByRole('tab', { name: 'Quran' });
      const terminal = bottomTabs.getByRole('tab', { name: 'Translation' });
      const code = bottomTabs.getByRole('tab', { name: 'Tafsir' });
      await expect(terminal).toHaveAttribute('aria-selected', 'true');
      await terminal.click();
      await expect(
        page.getByText('Select a passage to see its connections.')
      ).toBeVisible();
      await expectNoFrameScroll();
      await debug.click();
      await expect(page.getByRole('tabpanel', { name: 'Quran' })).toBeVisible();
      await debug.click();
      await expect(page.getByRole('tabpanel', { name: 'Quran' })).toBeVisible();
      if (!(await code.isVisible())) {
        await panelHeader
          .getByRole('button', { name: 'More bottom panel tabs' })
          .click();
        await page
          .getByRole('dialog', { name: 'More bottom panel tabs' })
          .getByRole('button', { name: 'Tafsir', exact: true })
          .click();
      } else await code.click();
      await expect(
        page.getByRole('tabpanel', { name: 'Tafsir' })
      ).toBeVisible();
      await expect(
        page.getByRole('tabpanel', { name: 'Translation' })
      ).toBeHidden();
      await expect
        .poll(() => config.layout)
        .toMatchObject({
          bottomTab: 'book:ibn-kathir',
          isBottomTabOpen: true,
        });
      await page.reload();
      await expect(code).toHaveAttribute('aria-selected', 'true');
      await panelHeader
        .getByRole('button', { name: 'Collapse bottom panel' })
        .click();
      await expect(page.getByRole('tabpanel', { name: 'Tafsir' })).toBeHidden();

      const clickEmptyTabBar = async () => {
        const { width, height } = (await bottomTabs.boundingBox())!;
        const position = { x: width - 6, y: height / 2 };
        const empty = await bottomTabs.evaluate((element, { x, y }) => {
          const rect = element.getBoundingClientRect();
          return document.elementFromPoint(rect.x + x, rect.y + y) === element;
        }, position);
        if (empty) await bottomTabs.click({ position });
        else await code.click();
      };
      await clickEmptyTabBar();
      await expect(
        page.getByRole('tabpanel', { name: 'Tafsir' })
      ).toBeVisible();
      await clickEmptyTabBar();
      await expect(
        page.getByRole('tabpanel', { name: 'Tafsir' })
      ).toBeVisible();
      await panelHeader
        .getByRole('button', { name: 'Collapse bottom panel' })
        .click();
      await expect(page.getByRole('tabpanel', { name: 'Tafsir' })).toBeHidden();
      await panelHeader
        .getByRole('button', { name: 'Expand bottom panel' })
        .click();
      await expect(
        page.getByRole('tabpanel', { name: 'Tafsir' })
      ).toBeVisible();
      if (await debug.isVisible()) {
        await code.press('ArrowLeft');
        await expect(debug).toBeFocused();
      } else {
        await panelHeader
          .getByRole('button', { name: 'More bottom panel tabs' })
          .click();
        await page
          .getByRole('dialog', { name: 'More bottom panel tabs' })
          .getByRole('button', { name: 'Quran', exact: true })
          .click();
      }
      await expect(debug).toHaveAttribute('aria-selected', 'true');
    });

    test('Suhuf resizes and restores the workspace without moving reading positions', async ({
      page,
    }, testInfo) => {
      const mobile = testInfo.project.name === 'mobile';
      test.setTimeout(90_000);
      const config: SuhufConfig = {
        layout: {
          isLeftTabOpen: true,
          leftTab: 'library',
          isBottomTabOpen: true,
          isSplit: true,
          splitRatio: [62, 38],
          mobileSplitRatio: [0, 0],
        },
        panels: [
          {
            direction: 'left',
            active: true,
            source: 'sahih',
            fileType: 'reading',
            activeTabId: 'book:sahih',
            tabs: [
              { id: 'book:sahih', fileType: 'reading', source: 'sahih' },
              {
                id: 'file:notes',
                fileType: 'user',
                source: 'notes',
                name: 'Notes',
              },
              {
                id: 'file:outline',
                fileType: 'user',
                source: 'outline',
                name: 'Outline',
              },
            ],
          },
          {
            activeTabId: 'book:indopak',
            tabs: [
              {
                id: 'book:indopak',
                fileType: 'reading',
                source: 'indopak',
                division: {
                  divisionType: QuranDivisionType.Surah,
                  divisionNumber: 2,
                },
              },
            ],
            direction: 'right',
            active: false,
            source: 'indopak',
            fileType: 'reading',
            division: {
              divisionType: QuranDivisionType.Surah,
              divisionNumber: 2,
            },
          },
        ],
      };
      const path = '/suhuf/resizable';
      const workspace = { _id: 'resizable', title: 'Study workspace', config };
      await mockAccount(page, {
        [path]: workspace,
        '/books': [
          { uuid: 'sahih', label: 'Sample reading' },
          { uuid: 'indopak', label: 'Sample Quran' },
        ],
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
        '/resources/notes': {
          fileFormat: 'document',
          path: 'my-files/Notes',
        },
      });
      let resizeSave: Promise<void> | undefined;
      await page.route(`http://localhost:4005${path}/config`, async (route) => {
        const patch: SuhufConfig = route.request().postDataJSON();
        await resizeSave;
        if (patch.layout) Object.assign(config.layout!, patch.layout);
        if (patch.panels) config.panels = patch.panels;
        if (patch.positions)
          config.positions = { ...config.positions, ...patch.positions };
        if (patch.readingFiles)
          config.readingFiles = {
            ...config.readingFiles,
            ...patch.readingFiles,
          };
        await route.fulfill({ json: workspace });
      });
      await page.route(
        /^http:\/\/localhost:4005\/books\/(sahih|indopak)\?/,
        async (route) => {
          const params = new URL(route.request().url()).searchParams;
          const after = Number(params.get('afterUuid'));
          const before = Number(params.get('beforeUuid'));
          const anchor =
            Number(params.get('atUuid')) ||
            (params.get('divisionNumber') === '2' ? 8 : 1);
          const start = after
            ? after + 1
            : Math.max(1, before ? before - 40 : anchor - 12);
          const end = Math.min(
            160,
            before ? before - 1 : (after ? after : anchor - 1) + 40
          );
          await route.fulfill({
            json: {
              data: Array.from({ length: end - start + 1 }, (_, index) => {
                const uuid = start + index;
                const text = `Passage-${String(uuid).padStart(3, '0')}`;
                return {
                  _id: `p${uuid}`,
                  uuid,
                  ayahNumber: uuid,
                  surahId: 'surah',
                  passage: {
                    uuid,
                    ayahNumber: uuid,
                    divisions: {
                      surah: uuid < 8 ? 1 : 2,
                      juz: 1,
                      manzil: 1,
                      ruku: 1,
                      hizb: 1,
                    },
                    starts: [],
                  },
                  content: { text: Array(6).fill(text).join(' ') },
                };
              }),
              ...(!after && !before && { anchorUuid: anchor }),
              hasPrevious: start > 1,
              prevCursor: start,
              hasNext: end < 160,
              nextCursor: end,
            },
          });
        }
      );
      await page.route(
        'http://localhost:4005/resources/notes/content',
        (route) =>
          route.fulfill({
            json: nativeDocument(
              Array.from(
                { length: 130 },
                (_, index) => `Note ${index + 1}`
              ).join('\n')
            ),
          })
      );
      await page.goto(path);
      const sidebar = page.getByRole('separator', { name: 'Resize sidebar' });
      const split = page.getByRole('separator', {
        name: 'Resize workspace split',
      });
      const bottom = page.getByRole('separator', {
        name: 'Resize bottom panel',
      });
      const splitKey = mobile ? 'mobileSplitRatio' : 'splitRatio';
      const initialRatio = mobile ? 50 : 62;
      await expect(split).toBeVisible({ timeout: 20_000 });
      await expect(split).toHaveAttribute(
        'aria-valuenow',
        String(initialRatio)
      );
      await expect(split).toHaveAttribute(
        'aria-orientation',
        mobile ? 'horizontal' : 'vertical'
      );
      await expect(sidebar).toHaveCSS('width', '6px');
      await expect(split).toHaveCSS(mobile ? 'height' : 'width', '6px');
      await expect(bottom).toHaveCSS('height', '6px');
      const railIcon = page
        .getByRole('navigation', { name: 'Suhuf sidebar' })
        .getByRole('button', { name: 'Library' })
        .locator('svg');
      await expect(railIcon).toHaveCSS('width', mobile ? '20px' : '25px');
      const sidebarFrame = page
        .getByRole('region', { name: 'Library sidebar' })
        .locator('xpath=../..');
      await expect(sidebarFrame).toHaveCSS('border-left-width', '0px');
      await expect(sidebarFrame).toHaveCSS('border-top-left-radius', '0px');
      await expect(sidebarFrame).toHaveCSS('border-bottom-left-radius', '0px');
      await expect(sidebarFrame).toHaveCSS('border-top-right-radius', '8px');
      const neutralBorder =
        mode === 'dark' ? 'rgb(63, 63, 63)' : 'rgb(214, 214, 214)';
      await expect(
        page.getByRole('navigation', { name: 'Suhuf sidebar' })
      ).toHaveCSS('border-right-color', neutralBorder);
      await expect(sidebarFrame).toHaveCSS('border-right-color', neutralBorder);
      await expect(
        page
          .getByRole('button', { name: 'List', exact: true })
          .first()
          .locator('..')
      ).toHaveCSS('border-right-color', neutralBorder);
      const readers = page.getByRole('region', { name: 'Book text' });
      for (const pane of ['Left pane', 'Right pane']) {
        const frame = page.getByRole('region', { name: pane, exact: true });
        await expect(frame).toHaveCSS('border-radius', '8px');
        const tab = frame.getByRole('tab', { selected: true });
        await expect(tab).toHaveCSS('border-top-left-radius', '8px');
        await expect(tab).toHaveCSS('height', '36px');
        await expect(frame.locator('[data-pane-tab-control]')).toHaveCSS(
          'padding-top',
          '0px'
        );
        await expect(frame.locator('[data-pane-tab-control]')).toHaveCSS(
          'box-shadow',
          'none'
        );
      }
      const bottomHeader = page.getByTestId('suhuf-bottom-panel-header');
      await expect(
        bottomHeader.getByRole('button', { name: 'Add sources' })
      ).toBeVisible();
      await expect(bottomHeader).toHaveCSS('padding-top', '0px');
      const activePane = page.locator('[data-active-pane]');
      await expect(activePane).toHaveCSS('border-top-width', '2px');
      const paneAccent = await activePane.evaluate(
        (element) => getComputedStyle(element).borderTopColor
      );
      expect(paneAccent).not.toBe(
        await activePane.evaluate(
          (element) => getComputedStyle(element).borderLeftColor
        )
      );
      const first = readers.first();
      const second = readers.nth(1);
      await expect(first.locator('[data-reading-line]').first()).toBeVisible();
      const firstPageHeight = await first.evaluate((element) => {
        const height = element.scrollHeight;
        element.scrollTop = height;
        return height;
      });
      await expect
        .poll(() => first.evaluate((element) => element.scrollHeight))
        .toBeGreaterThan(firstPageHeight);
      await first.evaluate((element, height) => {
        element.scrollTop = height + 72;
      }, firstPageHeight);
      await second.evaluate((element) => {
        element.scrollTop = 432;
      });
      await page.waitForTimeout(400);
      expect(config.positions).toBeUndefined();
      const beforeResize = structuredClone(config.positions);
      const topPassage = async (reader: Locator) =>
        reader.evaluate((element) => {
          const top = element.getBoundingClientRect().top;
          const line = Array.from(
            element.querySelectorAll('[data-reading-line]')
          ).find(
            (candidate) => candidate.getBoundingClientRect().bottom > top + 1
          );
          return line?.textContent?.match(/Passage-\d+/)?.[0];
        });
      const leftPassage = await topPassage(first);
      const rightPassage = await topPassage(second);
      expect(leftPassage).toMatch(/^Passage-/);
      expect(rightPassage).toMatch(/^Passage-/);
      expect(leftPassage).not.toBe(rightPassage);
      expect(Number(leftPassage?.split('-')[1])).toBeGreaterThan(40);

      const dragWhileSaveIsPending = async (
        divider: Locator,
        delta: { x: number; y: number },
        options?: Parameters<typeof dragSuhufDivider>[4]
      ) => {
        const { promise, resolve } = Promise.withResolvers<void>();
        resizeSave = promise;
        try {
          await dragSuhufDivider(page, divider, delta, mobile, options);
        } finally {
          resolve();
          resizeSave = undefined;
        }
      };
      const sidebarAtStart = Number(
        await sidebar.getAttribute('aria-valuenow')
      );
      const sidebarMax = Number(await sidebar.getAttribute('aria-valuemax'));
      const resizedSidebar = Math.min(sidebarAtStart + 24, sidebarMax);
      await dragWhileSaveIsPending(sidebar, { x: 24, y: 0 });
      await expect.poll(() => config.layout?.sidebarWidth).toBe(resizedSidebar);
      await dragWhileSaveIsPending(
        split,
        mobile ? { x: 0, y: 30 } : { x: 68, y: 0 }
      );
      await expect
        .poll(() => config.layout?.[splitKey]?.[0])
        .toBeGreaterThan(initialRatio);
      await dragWhileSaveIsPending(bottom, { x: 0, y: -55 }, { reverse: true });
      await expect
        .poll(() => config.layout?.bottomPanelSize)
        .toBeGreaterThan(25);
      await expect.poll(() => topPassage(first)).toBe(leftPassage);
      await expect.poll(() => topPassage(second)).toBe(rightPassage);
      expect(config.positions).toEqual(beforeResize);
      expect(
        config.layout?.[mobile ? 'splitRatio' : 'mobileSplitRatio']
      ).toEqual(mobile ? [62, 38] : [0, 0]);
      await page.mouse.move(0, 0);
      await screenshot(page, `suhuf-resizable-${mode}.png`);
      if (!mobile) {
        await split.hover();
        await screenshot(page, `suhuf-split-hover-${mode}.png`);
      }

      await bottom.press('End');
      await expect(bottom).toHaveAttribute(
        'aria-valuenow',
        (await bottom.getAttribute('aria-valuemax'))!
      );
      await bottom.press('Home');
      await expect(bottom).toHaveAttribute(
        'aria-valuenow',
        (await bottom.getAttribute('aria-valuemin'))!
      );
      await split.press('Home');
      await expect(split).toHaveAttribute(
        'aria-valuenow',
        (await split.getAttribute('aria-valuemin'))!
      );
      await expectSuhufPaneHeader(page, 'Left pane');
      await split.press('End');
      const largestSplit = Number(await split.getAttribute('aria-valuemax'));
      await expect(split).toHaveAttribute(
        'aria-valuenow',
        String(largestSplit)
      );
      await expectSuhufPaneHeader(page, 'Right pane');
      await split.press(mobile ? 'ArrowUp' : 'ArrowLeft');
      await expect(split).toHaveAttribute(
        'aria-valuenow',
        String(largestSplit - 5)
      );
      await expect
        .poll(() => config.layout?.[splitKey]?.[0])
        .toBe(largestSplit - 5);
      await page.getByRole('button', { name: 'Toggle split' }).click();
      await expect(readers).toHaveCount(1);
      await page.getByRole('button', { name: 'Toggle split' }).click();
      await expect(readers).toHaveCount(2);
      await expect.poll(() => topPassage(second)).toBe(rightPassage);

      const notes = page.getByRole('tab', { name: 'Notes' });
      const leftPane = page.getByRole('region', {
        name: 'Left pane',
        exact: true,
      });
      await selectSuhufTab(page, leftPane, 'Notes');
      await expectSuhufPaneHeader(page, 'Left pane');
      const editor = page.getByRole('textbox', { name: 'Document text' });
      await expect(editor).toBeVisible({ timeout: 20_000 });
      const editorInput = editor;
      const navbarSearch = page
        .getByRole('banner')
        .getByPlaceholder('Search Muminbook');
      await editorInput.focus();
      await expect(editorInput).toBeFocused();
      await page.keyboard.press('Control+k');
      await expect(navbarSearch).toBeFocused();
      if (mobile) {
        const closeSearch = page
          .getByRole('banner')
          .getByRole('button', { name: 'Close search' });
        await expect(closeSearch).toBeVisible();
        expect((await navbarSearch.boundingBox())!.width).toBeGreaterThan(
          page.viewportSize()!.width - 32
        );
        await closeSearch.click();
      } else {
        await navbarSearch.press('Escape');
      }
      const editorScroll = page.locator('[data-document-canvas]').locator('..');
      await editorScroll.evaluate((element) => {
        element.scrollTop = 900;
        element.dispatchEvent(new Event('scroll'));
      });
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await expect
        .poll(
          () =>
            Object.values(config.positions ?? {}).find(
              ({ id }) => id === 'document'
            )?.offset ?? 0
        )
        .toBeGreaterThan(100);
      const visibleNote = await editor
        .locator('p')
        .evaluateAll((paragraphs) => {
          const top = paragraphs[0]
            .closest('[data-document-canvas]')!
            .parentElement!.getBoundingClientRect().top;
          return paragraphs.find(
            (paragraph) => paragraph.getBoundingClientRect().top > top + 10
          )?.textContent;
        });
      const note = editor.getByText(visibleNote!, { exact: true });
      await expect(note).toBeInViewport();
      await bottom.press('ArrowUp');
      await expect(note).toBeInViewport();
      const restoredBottom = await bottom.getAttribute('aria-valuenow');
      await expect
        .poll(() => String(config.layout?.bottomPanelSize))
        .toBe(restoredBottom);
      await page.reload({ waitUntil: 'commit' });
      await expect(notes).toHaveAttribute('aria-selected', 'true', {
        timeout: 15_000,
      });
      await expect(editor).toBeVisible({ timeout: 15_000 });
      await expect(note).toBeInViewport({ timeout: 15_000 });
      await expect(sidebar).toHaveAttribute(
        'aria-valuenow',
        String(resizedSidebar)
      );
      await expect(bottom).toHaveAttribute('aria-valuenow', restoredBottom!);
      await selectSuhufTab(page, leftPane, 'Sample reading');
      await expect(split).toHaveAttribute(
        'aria-valuenow',
        String(largestSplit - 5)
      );
      await expect.poll(() => topPassage(first)).toBe(leftPassage);
      await expect.poll(() => topPassage(second)).toBe(rightPassage);

      if (mobile)
        await page.getByRole('button', { name: 'Toggle sidebar' }).click();
      await expect.poll(() => topPassage(first)).toBe(leftPassage);
      const readerBeforeDrawer = await first.evaluate((reader) => ({
        width: reader.clientWidth,
        scrollTop: reader.scrollTop,
      }));
      await page
        .getByRole('region', { name: 'Left pane' })
        .getByRole('button', { name: 'List', exact: true })
        .click();
      const bookSidebar = page.getByRole('region', { name: 'Book sidebar' });
      await expect(bookSidebar).toBeVisible();
      await expect(bookSidebar.getByRole('separator')).toHaveCount(0);
      await expect
        .poll(() => config.readingFiles?.[readingFileKey('sahih')]?.sidebarOpen)
        .toBe(true);
      expect(
        await first.evaluate((reader) => ({
          width: reader.clientWidth,
          scrollTop: reader.scrollTop,
        }))
      ).toEqual(readerBeforeDrawer);
      await page.reload({ waitUntil: 'commit' });
      await expect(bookSidebar).toBeVisible({ timeout: 15_000 });
    });

    test('Suhuf keeps visible tabs left aligned and reveals documents from each pane menu', async ({
      page,
    }, testInfo) => {
      test.setTimeout(120_000);
      const path = '/suhuf/independent-tabs';
      const names = (side: string) =>
        Array.from({ length: 6 }, (_, index) => {
          const id = `${side}-${index}`;
          return {
            id: `file:${id}`,
            fileType: 'user' as const,
            source: id,
            name:
              side === 'Right' && index === 0
                ? 'Monthly Quran study notes and references for the reading group.txt'
                : `${side} study material ${index + 1}.txt`,
          };
        });
      const leftTabs = names('Left');
      const rightTabs = names('Right');
      const config: SuhufConfig = {
        layout: {
          isSplit: true,
          leftTab: 'files',
          isLeftTabOpen: true,
          splitRatio: [50, 50],
        },
        panels: [
          {
            direction: 'left',
            active: true,
            fileType: 'reading',
            source: 'sahih',
            activeTabId: 'book:sahih',
            tabs: [
              { id: 'book:sahih', fileType: 'reading', source: 'sahih' },
              ...leftTabs,
            ],
          },
          {
            direction: 'right',
            active: false,
            fileType: 'user',
            source: rightTabs[0].source,
            activeTabId: rightTabs[0].id,
            tabs: rightTabs,
          },
        ],
      };
      const workspace = {
        _id: 'independent-tabs',
        title: 'Study tabs',
        config,
      };
      const pageData = {
        data: [
          {
            _id: 'opening',
            uuid: 1,
            ayahNumber: 1,
            surahId: 'surah',
            content: { text: 'Opening passage.' },
          },
        ],
        hasNext: false,
      };
      await mockAccount(page, {
        [path]: workspace,
        '/books': [
          { uuid: 'sahih', label: 'Quran translation' },
          { uuid: 'indopak', label: 'Arabic Quran' },
        ],
        '/books/sahih': pageData,
        '/books/indopak': pageData,
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
        '/resources': [
          { _id: 'shared-notes', name: 'Shared notes.txt', type: 'file' },
        ],
      });
      await page.route('http://localhost:4005/resources/*', (route) =>
        route.fulfill({
          json: { fileFormat: 'document', path: 'my-files/Study notes' },
        })
      );
      await page.route('http://localhost:4005/resources/*/content', (route) =>
        route.fulfill({ json: nativeDocument('Study notes.') })
      );
      let releaseSave: (() => void) | undefined;
      let delayed: Promise<void> | undefined;
      let saved = 0;
      await page.route(`http://localhost:4005${path}/config`, async (route) => {
        const patch = route.request().postDataJSON() as SuhufConfig;
        await delayed;
        if (patch.panels) config.panels = patch.panels;
        if (patch.layout) Object.assign(config.layout!, patch.layout);
        saved++;
        await route.fulfill({ json: workspace });
      });
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const left = page.getByRole('region', { name: 'Left pane', exact: true });
      const right = page.getByRole('region', {
        name: 'Right pane',
        exact: true,
      });
      const leftList = left.getByRole('tablist', { name: 'Left pane tabs' });
      const rightList = right.getByRole('tablist', { name: 'Right pane tabs' });
      const overflow = left.getByRole('button', {
        name: 'More left pane tabs',
      });
      await expect(overflow).toBeVisible();
      const overflowBox = (await overflow.boundingBox())!;
      const moveBox = (await left
        .getByRole('button', {
          name: 'Move to other pane',
        })
        .boundingBox())!;
      expect(
        moveBox.x - (overflowBox.x + overflowBox.width)
      ).toBeLessThanOrEqual(4);
      expect(
        Math.abs(
          overflowBox.y +
            overflowBox.height / 2 -
            (moveBox.y + moveBox.height / 2)
        )
      ).toBeLessThanOrEqual(1);
      await overflow.click();
      const overflowMenu = page.getByRole('dialog', {
        name: 'More left pane tabs',
      });
      await expect(overflowMenu).toHaveCSS('border-top-width', '1px');
      await expect(overflowMenu.getByRole('button').first()).toHaveCSS(
        'text-align',
        'left'
      );
      await expect(overflowMenu.locator('[data-part="arrow"]')).toHaveCount(0);
      expect((await overflowMenu.boundingBox())!.width).toBeLessThanOrEqual(
        176
      );
      await expect(overflowMenu).toHaveScreenshot(
        `suhuf-tab-overflow-${mode}.png`
      );
      await expect(overflowMenu).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
      );
      await expect(
        overflowMenu.getByRole('button', { name: 'Quran translation' })
      ).toHaveCount(0);
      await expect(
        overflowMenu.getByRole('button', { name: leftTabs.at(-1)!.name })
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(overflowMenu).toBeHidden();
      await expect(overflow).toBeFocused();
      const quranTab = leftList.getByRole('tab', { name: 'Quran translation' });
      const initialBar = (await leftList.boundingBox())!;
      const initialTab = (await quranTab.boundingBox())!;
      expect(initialBar.height).toBe(40);
      expect(initialTab.y - initialBar.y).toBeCloseTo(4);
      expect(initialTab.x).toBeCloseTo(initialBar.x);
      await expect(leftList).toHaveCSS('overflow-x', 'clip');
      const longTab = rightList.getByRole('tab', { name: rightTabs[0].name });
      const longTitle = longTab.locator('span');
      await expect(longTitle).toHaveCSS('text-overflow', 'ellipsis');
      expect((await longTab.boundingBox())!.width).toBeLessThanOrEqual(180);
      expect(
        await longTitle.evaluate(
          ({ scrollWidth, clientWidth }) => scrollWidth - clientWidth
        )
      ).toBeGreaterThan(0);
      if (testInfo.project.name === 'desktop') {
        await longTab.hover();
        const tooltip = page.getByRole('tooltip', { name: rightTabs[0].name });
        await expect(tooltip).toBeVisible();
        const shortTab = leftList.getByRole('tab', {
          name: 'Quran translation',
        });
        await shortTab.hover();
        await expect(tooltip).toBeHidden();
        await expect(shortTab).not.toHaveAttribute('aria-describedby');
      }
      for (const list of [leftList, rightList]) {
        await expect(list.locator('[data-overflowed]').first()).toBeHidden();
        await expect
          .poll(() => list.locator('[data-overflowed]').count())
          .toBeGreaterThan(0);
      }
      const fileTree = page.getByRole('region', { name: 'My Files sidebar' });
      const rail = page.getByRole('navigation', { name: 'Suhuf sidebar' });
      const library = page.getByRole('region', { name: 'Library sidebar' });
      await rightList.getByRole('tab', { name: rightTabs[0].name }).click();
      await expect(right).toHaveAttribute('data-active-pane', '');
      await expect.poll(() => config.panels?.[1].active).toBe(true);
      await expect(fileTree).toBeVisible();

      await expect.poll(() => config.layout?.leftTab).toBe('files');
      await fileTree.getByRole('button', { name: 'Shared notes.txt' }).click();
      await expect(
        page.getByText(
          'You can open up to 5 files or books in a Suhuf. Close one to open another.'
        )
      ).toBeVisible();
      await expect(
        rightList.getByRole('tab', { name: 'Shared notes.txt' })
      ).toHaveCount(0);
      config.panels![0].tabs = config.panels![0].tabs!.slice(0, 2);
      config.panels![1].tabs = rightTabs.slice(0, 1);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(right).toHaveAttribute('data-active-pane', '');
      const firstSaveCount = saved;
      delayed = new Promise<void>((resolve) => {
        releaseSave = resolve;
      });
      try {
        await fileTree
          .getByRole('button', { name: 'Shared notes.txt' })
          .click();
        await expect(
          rightList.getByRole('tab', { name: 'Shared notes.txt' })
        ).toHaveAttribute('aria-selected', 'true');
        await expect(
          rightList.getByRole('tab', { name: 'Shared notes.txt' })
        ).toBeInViewport({ ratio: 0.8 });
        expect(saved).toBe(firstSaveCount);
      } finally {
        releaseSave?.();
        delayed = undefined;
      }
      await expect.poll(() => saved).toBe(firstSaveCount + 1);
      await expect(
        leftList.getByRole('tab', { name: 'Quran translation' })
      ).toHaveAttribute('aria-selected', 'true');

      await selectSuhufTab(page, left, 'Quran translation');
      await expect(
        library.getByRole('button', { name: 'Quran translation' })
      ).toHaveAttribute('aria-current', 'true');
      await rail.getByRole('button', { name: 'My Files' }).click();
      await fileTree.getByRole('button', { name: 'Shared notes.txt' }).click();
      await expect(right).toHaveAttribute('data-active-pane', '');
      await expect(
        rightList.getByRole('tab', { name: 'Shared notes.txt' })
      ).toBeInViewport({ ratio: 0.8 });
      await expect(
        page.getByRole('tab', { name: 'Shared notes.txt' })
      ).toHaveCount(1);

      await rail.getByRole('button', { name: 'Library' }).click();
      await selectSuhufTab(page, left, 'Quran translation');
      await library.getByText('Arabic Quran', { exact: true }).click();
      await expect(
        leftList.getByRole('tab', { name: 'Arabic Quran' })
      ).toHaveAttribute('aria-selected', 'true');
      await rightList.getByRole('tab', { name: 'Shared notes.txt' }).click();
      await expect(
        fileTree.getByRole('button', { name: 'Shared notes.txt' })
      ).toHaveAttribute('aria-current', 'true');
      await rail.getByRole('button', { name: 'Library' }).click();
      await library.getByText('Arabic Quran', { exact: true }).click();
      await expect(left).toHaveAttribute('data-active-pane', '');
      await expect(
        leftList.getByRole('tab', { name: 'Arabic Quran' })
      ).toBeInViewport({ ratio: 0.8 });
      await expect(
        page
          .getByRole('region', { name: /^(Left|Right) pane$/ })
          .getByRole('tab', { name: 'Arabic Quran' })
      ).toHaveCount(1);

      await page.getByRole('button', { name: 'Toggle split' }).click();
      await expect(right).toHaveCount(0);
      const singleBar = (await leftList.boundingBox())!;
      const singleTab = (await leftList
        .getByRole('tab', { selected: true })
        .boundingBox())!;
      expect(singleBar.height).toBe(initialBar.height);
      expect(singleTab.y - singleBar.y).toBeCloseTo(
        initialTab.y - initialBar.y
      );
      await rail.getByRole('button', { name: 'My Files' }).click();
      await fileTree.getByRole('button', { name: 'Shared notes.txt' }).click();
      await expect(right).toHaveAttribute('data-active-pane', '');
      await expect
        .poll(() => config.layout?.isSplit && config.panels?.[1].active)
        .toBe(true);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(
        rightList.getByRole('tab', { name: 'Shared notes.txt' })
      ).toHaveAttribute('aria-selected', 'true');
      await expect(
        leftList.getByRole('tab', { name: 'Arabic Quran' })
      ).toHaveAttribute('aria-selected', 'true');
      await expect(
        page.getByRole('separator', { name: 'Resize workspace split' })
      ).toHaveCount(1);

      const pendingStart = saved;
      delayed = new Promise<void>((resolve) => {
        releaseSave = resolve;
      });
      try {
        await leftList.getByRole('tab', { name: 'Arabic Quran' }).click();
        await expect(left).toHaveAttribute('data-active-pane', '');
        await rightList.getByRole('tab', { name: 'Shared notes.txt' }).click();
        await expect(right).toHaveAttribute('data-active-pane', '');
        await page.getByRole('button', { name: 'Toggle bottom panel' }).click();
        await expect(
          page.getByRole('separator', { name: 'Resize bottom panel' })
        ).toBeVisible();
        expect(saved).toBe(pendingStart);
      } finally {
        releaseSave?.();
        delayed = undefined;
      }
      await expect.poll(() => saved).toBeGreaterThanOrEqual(pendingStart + 3);
      await expect.poll(() => config.layout?.isBottomTabOpen).toBe(true);
      expect(config.panels?.[1].active).toBe(true);
      if (testInfo.project.name === 'desktop') {
        await page.setViewportSize({ width: 850, height: 900 });
      }
      await overflow.click();
      const hidden = overflowMenu.getByRole('button').first();
      const hiddenName = await hidden.innerText();
      await hidden.press('Enter');
      await expect(overflowMenu).toBeHidden();
      const selectedFromOverflow = leftList.getByRole('tab', {
        name: hiddenName,
      });
      await expect(selectedFromOverflow).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(selectedFromOverflow).toBeInViewport({ ratio: 0.8 });
      const visibleTabs = await leftList.getByRole('tab').all();
      let nextX = (await leftList.boundingBox())!.x;
      for (const tab of visibleTabs) {
        const box = (await tab.boundingBox())!;
        expect(box.x).toBeCloseTo(nextX, 0);
        nextX += box.width;
      }
    });

    test('Suhuf loads the next page on the first scroll to the end in max mode', async ({
      page,
    }) => {
      const path = '/suhuf/maximized-pagination';
      await mockAccount(page, {
        [path]: {
          _id: 'maximized-pagination',
          title: 'Paginated reading',
          config: {
            panels: [
              {
                activeTabId: 'book:sahih',
                tabs: [
                  {
                    id: 'book:sahih',
                    fileType: 'reading',
                    source: 'sahih',
                  },
                ],
                active: true,
                direction: 'left',
                fileType: 'reading',
                source: 'sahih',
              },
            ],
          },
        },
        '/books': [{ uuid: 'sahih', label: 'Quran translation' }],
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
        '/suhuf/quran-reading-preferences': { readingTextScale: { en: 160 } },
      });
      const nextPageCursors: number[] = [];
      const initialPage = Promise.withResolvers<void>();
      await page.route(
        /^http:\/\/localhost:4005\/books\/sahih\?/,
        async (route) => {
          const after = new URL(route.request().url()).searchParams.get(
            'afterUuid'
          );
          if (!after) await initialPage.promise;
          const start = Number(after) + 1;
          if (after) nextPageCursors.push(Number(after));
          return route.fulfill({
            json: {
              data: Array.from({ length: 40 }, (_, index) => {
                const uuid = start + index;
                return {
                  _id: String(uuid),
                  uuid,
                  ayahNumber: uuid,
                  surahId: 'surah',
                  content: { text: `Passage ${uuid}.` },
                };
              }),
              hasNext: !after,
              nextCursor: after ? null : 40,
            },
          });
        }
      );

      await page.goto(path);
      const reader = page.getByRole('region', { name: 'Book text' });
      try {
        await page
          .getByRole('button', { name: 'Maximize reading area' })
          .click();
      } finally {
        initialPage.resolve();
      }
      await expect(
        page.getByRole('button', { name: 'Reading toolbars' })
      ).toHaveAttribute('aria-pressed', 'false');
      await expect(reader.getByText('Passage 1.')).toBeVisible({
        timeout: 20_000,
      });
      const pageToViewportRatio = await reader.evaluate(
        (element) => element.scrollHeight / element.clientHeight
      );
      expect(pageToViewportRatio).toBeGreaterThan(3);
      expect(pageToViewportRatio).toBeLessThan(5);
      expect(nextPageCursors).toEqual([]);

      const firstPageHeight = await reader.evaluate(async (element) => {
        const height = element.scrollHeight;
        // Send two downward scroll events close together to exercise fast scrolling.
        await new Promise<void>((resolve) => {
          element.addEventListener('scroll', () => resolve(), { once: true });
          element.scrollTop = 1;
        });
        element.scrollTop = height;
        return height;
      });
      await expect.poll(() => nextPageCursors).toEqual([40]);
      await expect
        .poll(() => reader.evaluate((element) => element.scrollHeight))
        .toBeGreaterThan(firstPageHeight);
      await reader.evaluate((element, top) => {
        element.scrollTop = top;
      }, firstPageHeight);
      await expect(reader.getByText('Passage 41.')).toBeInViewport();
    });

    test('Suhuf moves a document across panes and restores both maximized views', async ({
      page,
    }, testInfo) => {
      test.setTimeout(60_000);
      const config: SuhufConfig = {
        layout: {
          isLeftTabOpen: true,
          isBottomTabOpen: true,
          bottomPanelSize: 30,
        },
        panels: [
          {
            activeTabId: 'book:sahih',
            tabs: [{ id: 'book:sahih', fileType: 'reading', source: 'sahih' }],
            active: true,
            direction: 'left',
            fileType: 'reading',
            source: 'sahih',
          },
        ],
      };
      const workspace = { _id: 'focus-test', title: 'Focused reading', config };
      await mockAccount(page, {
        '/suhuf/focus-test': workspace,
        '/windows': [
          {
            _id: 'focus-window',
            type: 'Suhuf',
            typeId: { _id: 'focus-test', title: 'Focused reading' },
          },
        ],
        '/books': [{ uuid: 'sahih', label: 'Quran translation' }],
        '/books/sahih': {
          hasNext: false,
          data: [
            {
              _id: '1',
              uuid: 1,
              ayahNumber: 1,
              surahId: 'surah',
              content: { text: 'Opening passage.' },
            },
          ],
        },
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
      });
      await page.route(
        'http://localhost:4005/suhuf/focus-test/config',
        async (route) => {
          const patch: SuhufConfig = route.request().postDataJSON();
          if (patch.layout) Object.assign(config.layout!, patch.layout);
          if (patch.panels) config.panels = patch.panels;
          if (patch.readingFiles)
            config.readingFiles = {
              ...config.readingFiles,
              ...patch.readingFiles,
            };
          await route.fulfill({ json: workspace });
        }
      );
      await page.goto('/suhuf/focus-test');
      const toolbarsToggle = page.getByRole('button', {
        name: 'Reading toolbars',
      });
      const left = page.getByRole('region', { name: 'Left pane', exact: true });
      const right = page.getByRole('region', {
        name: 'Right pane',
        exact: true,
      });
      const move = (pane: Locator) =>
        pane.getByRole('button', { name: 'Move to other pane' });
      await expect(move(left).locator('svg')).toHaveCSS('width', '20px');
      const strip = left.locator('[data-pane-tab-control]');
      const stripBox = (await strip.boundingBox())!;
      const actionBox = (await move(left).boundingBox())!;
      expect(actionBox.y + actionBox.height / 2).toBeCloseTo(
        stripBox.y + stripBox.height / 2
      );
      await move(left).click();
      await expect(
        right.getByRole('tab', { name: 'Quran translation' })
      ).toHaveAttribute('aria-selected', 'true');
      await expect(
        left.getByRole('tab', { name: 'Quran translation' })
      ).toHaveCount(0);
      await expect(move(right).locator('svg')).toHaveCSS(
        'transform',
        testInfo.project.name === 'mobile'
          ? 'matrix(0, -1, 1, 0, 0, 0)'
          : 'matrix(-1, 0, 0, 1, 0, 0)'
      );
      await move(right).click();
      await expect(
        left.getByRole('tab', { name: 'Quran translation' })
      ).toHaveAttribute('aria-selected', 'true');
      await expect(
        right.getByRole('tab', { name: 'Quran translation' })
      ).toHaveCount(0);

      await expect(toolbarsToggle).toHaveCount(0);
      await page.getByRole('button', { name: 'Maximize reading area' }).click();
      await expect(page.getByRole('banner')).toBeHidden();
      await expect(
        page.getByRole('navigation', { name: 'Open windows' })
      ).toBeHidden();
      await expect(
        page.getByRole('navigation', { name: 'Suhuf sidebar' })
      ).toBeHidden();
      await expect(right).toBeVisible();
      const controls = page.getByRole('group', {
        name: 'Maximized reading controls',
      });
      const hideControls = controls.getByRole('button', {
        name: 'Hide reading controls',
      });
      const showControls = controls.getByRole('button', {
        name: 'Show reading controls',
      });
      const splitToggle = controls.getByRole('button', {
        name: 'Toggle split',
      });
      const toolbarsSlash = toolbarsToggle.locator(':scope > svg > path');
      await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'false');
      await expect(toolbarsSlash).toBeVisible();
      await toolbarsToggle.click();
      await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'true');
      await expect(toolbarsSlash).toHaveCount(0);
      const restore = controls.getByRole('button', {
        name: 'Restore workspace',
      });
      const title = controls.getByText('Focused reading', { exact: true });
      await expect(title).toBeVisible();
      await expect(
        controls.getByRole('button', { name: 'Play', exact: true })
      ).toHaveCount(0);
      await expect(hideControls).toHaveAttribute('aria-expanded', 'true');
      const headerBox = (await controls.boundingBox())!;
      const centerX = headerBox.x + headerBox.width / 2;
      const centerY = headerBox.y + headerBox.height / 2;
      for (const item of [title, splitToggle, toolbarsToggle, restore]) {
        const box = (await item.boundingBox())!;
        expect(Math.abs(box.y + box.height / 2 - centerY)).toBeLessThan(1);
      }
      const titleBox = (await title.boundingBox())!;
      const splitBox = (await splitToggle.boundingBox())!;
      const restoreBox = (await restore.boundingBox())!;
      const chevronBox = (await hideControls.boundingBox())!;
      expect(titleBox.x + titleBox.width).toBeLessThan(splitBox.x);
      expect(splitBox.width).toEqual(restoreBox.width);
      expect(
        Math.abs((titleBox.x + restoreBox.x + restoreBox.width) / 2 - centerX)
      ).toBeLessThan(1);
      expect(
        Math.abs(chevronBox.x + chevronBox.width / 2 - centerX)
      ).toBeLessThan(1);
      expect(chevronBox.y).toBeGreaterThanOrEqual(
        headerBox.y + headerBox.height - 1
      );
      await expect(hideControls.locator('..')).toHaveCSS(
        'border-top-width',
        '0px'
      );
      const dividerLine = () =>
        controls.evaluate((element) => {
          const line = getComputedStyle(element, '::before');
          return {
            width: Number.parseFloat(line.width),
            color: line.backgroundColor,
          };
        });
      expect((await dividerLine()).width).toBeCloseTo(headerBox.width);
      await page.mouse.move(0, 0);
      await expect(controls).toHaveScreenshot(
        `suhuf-maximized-controls-${mode}.png`
      );

      const expandedPaneTop = (await left.boundingBox())!.y;
      const activePaneAccent = await left.evaluate(
        (element) => getComputedStyle(element).borderTopColor
      );
      await hideControls.click();
      await expect(showControls).toHaveAttribute('aria-expanded', 'false');
      const chevronIcon = showControls.locator('svg');
      const chevronSurface = showControls.locator('..');
      await expect(chevronIcon).toHaveCSS('width', '14px');
      await expect(chevronIcon).toHaveCSS('stroke', 'rgb(255, 255, 255)');
      await expect(chevronSurface).toHaveCSS(
        'background-color',
        activePaneAccent
      );
      await expect(chevronSurface).toHaveCSS('border-top-width', '0px');
      await expect(chevronSurface).toHaveCSS('border-top-left-radius', '0px');
      await expect(chevronSurface).toHaveCSS('border-top-right-radius', '0px');
      expect(await dividerLine()).toEqual({
        width: headerBox.width,
        color: activePaneAccent,
      });
      if (testInfo.project.name === 'desktop') {
        await showControls.hover();
        await expect(chevronIcon).toHaveCSS('stroke', 'rgb(255, 255, 255)');
      }
      await page.mouse.move(0, 0);
      await expect(chevronSurface).toHaveScreenshot(
        `suhuf-maximized-chevron-collapsed-${mode}.png`
      );
      const arrowBox = (await showControls.boundingBox())!;
      expect(Math.abs(arrowBox.x + arrowBox.width / 2 - centerX)).toBeLessThan(
        1
      );
      await expect(controls).toHaveCSS('height', '0px');
      expect((await left.boundingBox())!.y).toBeLessThan(expandedPaneTop);
      await expect(title).toBeHidden();
      await expect(splitToggle).toBeHidden();
      await expect(toolbarsToggle).toBeHidden();
      await expect(restore).toBeHidden();
      const readingTools = left.getByRole('navigation', {
        name: 'Reading tools',
      });
      await expect(readingTools.getByRole('button')).toHaveCount(6);
      await expect(
        readingTools.getByRole('button', { name: 'Bookmark passage' })
      ).toBeVisible();
      await expect(
        readingTools.getByRole('button', { name: 'Select text' })
      ).toBeVisible();
      const chapterList = left.getByRole('button', {
        name: 'List',
        exact: true,
      });
      const bookSidebar = left.getByRole('region', { name: 'Book sidebar' });
      await expect(chapterList).toBeVisible();
      await expect(
        left.getByRole('button', { name: 'Comments', exact: true })
      ).toBeVisible();
      await expect(
        left.getByRole('button', { name: 'Highlights', exact: true })
      ).toBeVisible();
      await chapterList.click();
      await expect(bookSidebar).toBeVisible();
      await chapterList.click();
      await expect(bookSidebar).toBeHidden();
      const mobile = testInfo.project.name === 'mobile';
      const split = page.getByRole('separator', {
        name: 'Resize workspace split',
      });
      await expect(split).toBeVisible();
      const sizeBeforeDrag = await split.getAttribute('aria-valuenow');
      await dragSuhufDivider(
        page,
        split,
        mobile ? { x: 0, y: 52 } : { x: -82, y: 0 },
        mobile
      );
      const maximizedSplit = await split.getAttribute('aria-valuenow');
      expect(maximizedSplit).not.toBe(sizeBeforeDrag);
      const ratioKey = mobile ? 'mobileSplitRatio' : 'splitRatio';
      await expect
        .poll(() => config.layout?.[ratioKey]?.[0])
        .toBe(Number(maximizedSplit));
      await showControls.press('Enter');
      await expect(hideControls).toHaveAttribute('aria-expanded', 'true');
      await expect(title).toBeVisible();
      await chapterList.click();
      await expect(bookSidebar).toBeVisible();
      await toolbarsToggle.click();
      await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'false');
      await expect(toolbarsSlash).toBeVisible();
      await expect(bookSidebar).toBeHidden();
      await expect(chapterList).toBeHidden();
      await expect(
        left.getByRole('navigation', { name: 'Reading tools' })
      ).toBeHidden();
      await page.mouse.move(0, 0);
      await expect(controls).toHaveScreenshot(
        `suhuf-maximized-controls-hidden-toolbars-${mode}.png`
      );
      await hideControls.click();
      await expect(toolbarsToggle).toBeHidden();
      await showControls.press('Enter');
      await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'false');
      await expect(chapterList).toBeHidden();
      await toolbarsToggle.click();
      await expect(toolbarsSlash).toHaveCount(0);
      await expect(bookSidebar).toBeVisible();
      await expect(
        left.getByRole('navigation', { name: 'Reading tools' })
      ).toBeVisible();
      await chapterList.click();
      await splitToggle.click();
      await expect(right).toHaveCount(0);
      await expect(split).toHaveCount(0);
      await splitToggle.click();
      await expect(right).toBeVisible();
      await chapterList.click();
      await toolbarsToggle.click();
      await expect(chapterList).toBeHidden();
      await restore.click();
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(toolbarsToggle).toHaveCount(0);
      await expect(bookSidebar).toBeVisible();
      await expect(
        left.getByRole('navigation', { name: 'Reading tools' })
      ).toBeVisible();
      await expect(split).toHaveAttribute('aria-valuenow', maximizedSplit!);

      const bottom = page.getByTestId('suhuf-bottom-panel-header');
      await bottom
        .getByRole('button', { name: 'Maximize bottom panel' })
        .click();
      await expect(page.getByRole('banner')).toBeHidden();
      await expect(toolbarsToggle).toHaveCount(0);
      await expect(left).toBeHidden();
      await expect(
        page.getByRole('separator', { name: 'Resize bottom panel' })
      ).toHaveCount(0);
      await bottom
        .getByRole('button', { name: 'Restore bottom panel' })
        .click();
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(left).toBeVisible();
      await expect(bookSidebar).toBeVisible();
      await expect(
        page.getByRole('separator', { name: 'Resize bottom panel' })
      ).toHaveAttribute('aria-valuenow', '30');
    });

    test('Suhuf editor uses the workspace palette', async ({ page }) => {
      await mockAccount(page, {
        '/suhuf/editor-test': {
          _id: 'editor-test',
          title: 'Editor test',
          config: {
            panels: [
              {
                activeTabId: 'editor',
                tabs: [{ id: 'editor', fileType: 'user' }],
                active: true,
                direction: 'left',
                fileType: 'user',
              },
            ],
          },
        },
        '/books': [],
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
      });
      await page.goto('/suhuf/editor-test');
      const editor = page
        .locator('.monaco-editor .monaco-editor-background')
        .first();
      await expect(editor).toBeVisible({ timeout: 20_000 });
      await expect(editor).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
    });

    test('Suhuf recitation follows the current ayah without moving the reader', async ({
      page,
    }, testInfo) => {
      testInfo.setTimeout(130_000);
      await page.addInitScript(() => {
        document.addEventListener(
          'loadedmetadata',
          (event) => {
            if (event.target instanceof HTMLAudioElement)
              event.target.playbackRate = 0.125;
          },
          true
        );
      });
      const surahs = [
        {
          _id: 'opening',
          uuid: 1,
          name: 'Al-Fatihah',
          transliteration: 'Al-Fatihah',
          totalAyat: 7,
        },
        {
          _id: 'cow',
          uuid: 2,
          name: 'Al-Baqarah',
          transliteration: 'Al-Baqarah',
          totalAyat: 286,
        },
      ];
      const text = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
      const nextAyah = 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ';
      const words = text.split(' ').map((text, index) => ({
        position: index + 1,
        text,
        char_type_name: 'word',
      }));
      const readingAyat = Array.from({ length: 40 }, (_, i) => i + 1).map(
        (uuid) => {
          const opening = uuid <= surahs[0].totalAyat;
          const ayahNumber = opening ? uuid : uuid - surahs[0].totalAyat;
          return {
            _id: String(uuid),
            uuid,
            surahId: opening ? 'opening' : 'cow',
            surahStart: ayahNumber === 1,
            ayahNumber,
            passage: {
              uuid,
              ayahNumber,
              divisions: {
                surah: opening ? 1 : 2,
                juz: 1,
                manzil: 1,
                hizb: 1,
                ruku: opening ? 1 : 2,
              },
              starts: ayahNumber === 1 ? ['surah'] : [],
            },
            content: {
              text:
                uuid === 1
                  ? text
                  : uuid === 2
                    ? nextAyah
                    : `${nextAyah} `.repeat(4).trim(),
            },
            words: uuid === 1 ? words : undefined,
          };
        }
      );
      const url = (surah: number) => `https://audio.example.test/${surah}.wav`;
      const recordings = Object.fromEntries(
        surahs.map(({ uuid }) => [
          `/books/quran-recitations/7/${uuid}`,
          {
            audioUrl: url(uuid),
            timings: [
              {
                ayah: 1,
                startMs: 1000,
                endMs: 10000,
                words: [
                  [1, 1000, 4000],
                  [2, 4000, 6000],
                  [3, 6000, 8000],
                  [4, 8000, 10000],
                ],
              },
              { ayah: 2, startMs: 10000, endMs: 30000 },
            ],
          },
        ])
      );
      const legacyLayout = { isBottomTabOpen: false };
      const config: SuhufConfig = {
        layout: legacyLayout,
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
            active: true,
            direction: 'left',
            fileType: 'reading',
            source: 'indopak',
          },
        ],
      };
      const first = {
        _id: 'recitation-test',
        title: 'First recitation',
        createdAt: date,
        config,
      };
      const second = {
        ...first,
        _id: 'another-recitation',
        title: 'Second recitation',
        config: { ...config },
      };
      await mockAccount(page, {
        '/windows': [first, second].map(({ _id, title }) => ({
          _id: `window-${_id}`,
          type: 'Suhuf',
          typeId: { _id, title },
        })),
        '/suhuf/recitation-test': first,
        '/suhuf/another-recitation': second,
        '/suhuf/recitation-test/config': {},
        '/suhuf/another-recitation/config': {},
        '/windows/sada': {
          open: true,
          view: 'browse',
          category: 'Surahs',
          reciter: '',
          search: '',
        },
        '/books': [{ uuid: 'indopak', label: 'The Quran' }],
        '/books/quran-structure': {},
        '/books/surahs': surahs,
        '/books/juz': [],
        ...recordings,
      });
      let savedReadingUuid: number | undefined;
      await page.route(
        'http://localhost:4005/suhuf/recitation-test/config',
        (route) => {
          const patch = route.request().postDataJSON() as SuhufConfig;
          if (patch.panels) config.panels = patch.panels;
          if (patch.layout)
            config.layout = { ...config.layout, ...patch.layout };
          if (patch.recitationAyah !== undefined)
            config.recitationAyah = patch.recitationAyah;
          if (patch.positions) {
            config.positions = { ...config.positions, ...patch.positions };
            savedReadingUuid = Object.values(patch.positions)[0]?.uuid;
          }
          return route.fulfill({ json: { ...first, config } });
        }
      );
      await page.route(
        'http://localhost:4005/suhuf/another-recitation/config',
        (route) => {
          const patch = route.request().postDataJSON() as SuhufConfig;
          const previous = second.config;
          second.config = {
            ...previous,
            ...patch,
            layout: { ...previous.layout, ...patch.layout },
            positions: { ...previous.positions, ...patch.positions },
          };
          return route.fulfill({ json: second });
        }
      );
      await page.route('http://localhost:4005/books/indopak?**', (route) => {
        const params = new URL(route.request().url()).searchParams;
        const anchorUuid = Number(params.get('atUuid') ?? 1);
        return route.fulfill({
          json: {
            anchorUuid,
            data:
              params.get('limit') === '1'
                ? readingAyat.filter(({ uuid }) => uuid === anchorUuid)
                : readingAyat,
            hasNext: false,
          },
        });
      });
      await page.route(
        (url) => url.hostname === 'audio.example.test' || isSadaMedia(url),
        recitationMedia(30)
      );
      await page.goto('/suhuf/recitation-test', {
        waitUntil: 'domcontentloaded',
      });
      const ayah = page.locator(
        '[data-reading-ayah="2"] > [data-reading-text]'
      );
      const selectedBackground =
        mode === 'dark' ? 'rgb(59, 59, 59)' : 'rgb(215, 214, 214)';
      const hoverBackground =
        mode === 'dark' ? 'rgb(41, 41, 41)' : 'rgb(222, 222, 222)';
      await expect(ayah).toBeVisible({ timeout: 20_000 });
      if (!testInfo.project.use.hasTouch) {
        await ayah.hover();
        await expect(ayah).toHaveCSS('background-color', hoverBackground);
      }
      expect(
        await ayah.evaluate(
          (element) => getComputedStyle(element, '::selection').backgroundColor
        )
      ).toBe(selectedBackground);
      const windowTab = (name: string) =>
        page
          .locator('[data-window-tab]')
          .getByRole('button', { name, exact: true });
      const firstTab = windowTab(first.title);
      const secondTab = windowTab(second.title);
      const activateTab = async (tab: Locator) => {
        await tab.click();
        await expect(tab).toHaveAttribute('aria-current', 'page', {
          timeout: 15_000,
        });
        await expect(tab).toBeEnabled();
      };
      const playingDescription = 'Suhuf. Audio playing';
      await expect(firstTab).toHaveAccessibleDescription('Suhuf');
      const rail = page.getByRole('navigation', { name: 'Suhuf sidebar' });
      const goToAyah = (surah: number, ayahNumber: number) =>
        rail.getByRole('button', {
          name: `Go to Surah ${surah}, ayah ${ayahNumber}`,
        });
      const widget = rail.getByRole('region', { name: 'rail playback widget' });
      const play = widget.getByRole('button', { name: 'Play', exact: true });
      const media = page.locator('audio');
      const firstAyahText = page
        .locator('[data-reading-ayah="1"] [data-reading-text]')
        .first();
      await expect(play).toBeVisible();
      await expect(media).toHaveCount(0);
      await firstAyahText.click();
      const passageMenu = page.getByRole('dialog', {
        name: 'Passage connections',
      });
      await expect(passageMenu).toBeVisible();
      await expect(rail).not.toContainText(text);
      await expect(media).toHaveCount(0);
      await passageMenu.getByRole('button', { name: 'Play ayah' }).click();
      await expect(passageMenu).toBeHidden();
      await expect(goToAyah(1, 1)).toBeVisible();
      await expect(firstTab).toHaveAccessibleDescription(playingDescription);
      await expect(secondTab).toHaveAccessibleDescription('Suhuf');
      await page.getByRole('button', { name: 'Maximize reading area' }).click();
      const maximized = page.getByRole('group', {
        name: 'Maximized reading controls',
      });
      const pauseInHeader = maximized.getByRole('button', {
        name: 'Pause',
        exact: true,
      });
      await expect(pauseInHeader).toBeInViewport();
      const transport = maximized.getByRole('group', {
        name: 'Recitation playback',
      });
      await expect(
        transport.getByRole('button', { name: 'Previous recitation' })
      ).toBeVisible();
      await expect(
        transport.getByRole('button', { name: 'Next recitation' })
      ).toBeEnabled();
      await expect(transport.getByLabel('Elapsed playback time')).toHaveText(
        /^\d+:\d{2}$/u
      );
      const titleInHeader = maximized.getByText(first.title, { exact: true });
      const restore = maximized.getByRole('button', {
        name: 'Restore workspace',
      });
      const headerBox = (await maximized.boundingBox())!;
      const transportBox = (await transport.boundingBox())!;
      const titleBox = (await titleInHeader.boundingBox())!;
      const restoreBox = (await restore.boundingBox())!;
      expect(transportBox.x + transportBox.width / 2).toBeCloseTo(
        headerBox.x + headerBox.width / 2,
        0
      );
      expect(titleBox.x + titleBox.width).toBeLessThan(transportBox.x);
      expect(transportBox.x + transportBox.width).toBeLessThan(restoreBox.x);
      const headerScreenshot = testInfo.outputPath(
        'suhuf-maximized-playback.png'
      );
      await maximized.screenshot({ path: headerScreenshot });
      await testInfo.attach('suhuf-maximized-playback', {
        path: headerScreenshot,
        contentType: 'image/png',
      });
      await pauseInHeader.click();
      await expect
        .poll(() => media.evaluate((element) => element.paused))
        .toBe(true);
      await maximized
        .getByRole('button', { name: 'Play', exact: true })
        .click();
      await expect
        .poll(() => media.evaluate((element) => element.paused))
        .toBe(false);
      await transport.getByRole('button', { name: 'Next recitation' }).click();
      await expect(media).toHaveAttribute('src', url(2));
      await transport
        .getByRole('button', { name: 'Previous recitation' })
        .click();
      await expect(media).toHaveAttribute('src', url(1));
      await restore.click();
      await expect(
        widget.getByRole('button', { name: 'Pause', exact: true })
      ).toBeVisible();
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 1.5;
      });
      await expect(goToAyah(1, 1)).toBeVisible();
      const search = rail.getByRole('button', { name: 'Search' });
      await expect(
        widget.getByRole('button', { name: 'Open Sada' })
      ).toHaveCount(0);
      const pause = widget.getByRole('button', { name: 'Pause', exact: true });
      await expect(pause).toBeVisible();
      const accent =
        mode === 'dark' ? 'rgb(151, 237, 230)' : 'rgb(22, 101, 97)';
      await expect(goToAyah(1, 1)).toHaveCSS('color', accent);
      await expect(pause).toHaveCSS('color', accent);
      await expect(
        widget.getByRole('slider', { name: 'Playback position' })
      ).toHaveCSS('background-color', accent);
      const searchBox = (await search.boundingBox())!;
      const widgetBox = (await widget.boundingBox())!;
      const railBox = (await rail.boundingBox())!;
      expect(widgetBox.y).toBeGreaterThanOrEqual(
        searchBox.y + searchBox.height
      );
      expect(widgetBox.x + widgetBox.width).toBeLessThanOrEqual(
        railBox.x + railBox.width
      );
      await expect(
        widget.getByRole('slider', { name: 'Playback position' })
      ).toBeVisible();
      const railSeek = widget.getByRole('slider', {
        name: 'Playback position',
      });
      await expect(railSeek).toHaveAttribute('aria-orientation', 'vertical');
      await railSeek.press('Home');
      await expect
        .poll(() =>
          media.evaluate((element: HTMLAudioElement) => element.currentTime)
        )
        .toBeLessThan(1);
      await page.screenshot({
        path: testInfo.outputPath('recitation-controls.png'),
      });
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 12;
      });
      await expect(goToAyah(1, 2)).toBeVisible();
      const reader = page.getByRole('region', { name: 'Book text' });
      const readingScroll = await reader.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        return element.scrollTop;
      });
      expect(readingScroll).toBeGreaterThan(0);
      const readingPosition = page
        .getByRole('navigation', { name: 'Reading tools' })
        .getByRole('button', { name: /^Jump from Surah/ });
      await expect(readingPosition).toHaveAccessibleName(
        /^Jump from Surah (?:1, Ayah [3-7]|2, Ayah \d+)$/
      );
      expect(savedReadingUuid).toBeUndefined();
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await expect.poll(() => savedReadingUuid ?? 0).toBeGreaterThan(2);
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 1.5;
      });
      await expect(goToAyah(1, 1)).toBeVisible();
      expect(await reader.evaluate((element) => element.scrollTop)).toBe(
        readingScroll
      );
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 12;
      });
      await expect(goToAyah(1, 2)).toBeVisible();
      await expect(passageMenu).toBeHidden();
      await goToAyah(1, 2).click();
      await expect(
        page.locator('[data-reading-passage-uuid="2"]').first()
      ).toBeInViewport();
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await expect.poll(() => savedReadingUuid ?? 0).toBe(2);
      const readingUuidBeforeReload = savedReadingUuid;
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = element.duration - 0.05;
      });
      await expect(media).toHaveAttribute('src', url(2));
      await expect(pause).toBeVisible();
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 5;
      });
      const slider = widget.getByRole('slider', { name: 'Playback position' });
      await expect
        .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
        .toBeGreaterThanOrEqual(5);
      await activateTab(secondTab);
      await expect(page).toHaveURL(/\/suhuf\/another-recitation$/);
      await expect(play).toBeVisible();
      await expect(firstTab).toHaveAccessibleDescription(playingDescription);
      await firstAyahText.click();
      await expect(firstTab).toHaveAccessibleDescription(playingDescription);
      await passageMenu.getByRole('button', { name: 'Play ayah' }).click();
      await expect(goToAyah(1, 1)).toBeVisible();
      await expect(pause).toBeVisible();
      await expect(media).toHaveAttribute('src', url(1));
      await expect(secondTab).toHaveAccessibleDescription(playingDescription);
      await expect(firstTab).toHaveAccessibleDescription('Suhuf');
      await activateTab(firstTab);
      await expect(play).toBeVisible();
      const savedPosition = Number(await slider.getAttribute('aria-valuenow'));
      expect(savedPosition).toBeGreaterThanOrEqual(5);
      await activateTab(windowTab('Sada'));
      const browse = page.getByRole('region', { name: 'Browse recitations' });
      await expect(browse).toBeVisible();
      await expect(secondTab).toHaveAccessibleDescription(playingDescription);
      await page
        .getByRole('button', { name: `Playback controls for ${second.title}` })
        .click();
      const tabPlayer = page.getByRole('dialog', { name: 'Al-Fatihah' });
      await tabPlayer
        .getByRole('button', { name: 'Pause', exact: true })
        .click();
      await expect(secondTab).toHaveAccessibleDescription('Suhuf');
      await expect(browse).toBeVisible();
      await tabPlayer
        .getByRole('button', { name: 'Play', exact: true })
        .click();
      await expect(secondTab).toHaveAccessibleDescription(playingDescription);
      await page.keyboard.press('Escape');
      await expect(tabPlayer).toBeHidden();
      await browse.getByRole('button', { name: /Al-Fatihah.*Alafasy/ }).click();
      await expect(media).toHaveAttribute('src', url(1));
      await expect(secondTab).toHaveAccessibleDescription('Suhuf');
      await activateTab(firstTab);
      await expect(play).toBeVisible();
      expect(Number(await slider.getAttribute('aria-valuenow'))).toBe(
        savedPosition
      );
      await play.click();
      await expect(media).toHaveAttribute('src', url(2));
      await expect(pause).toBeVisible();
      await expect(firstTab).toHaveAccessibleDescription(playingDescription);
      await expect
        .poll(() =>
          media.evaluate((element: HTMLAudioElement) => element.currentTime)
        )
        .toBeGreaterThanOrEqual(savedPosition - 0.5);
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 5;
      });
      await expect(goToAyah(2, 1)).toBeVisible();
      await pause.click();
      await expect(firstTab).toHaveAccessibleDescription('Suhuf');
      const pausedPosition = (await slider.getAttribute('aria-valuenow'))!;
      await expect(
        rail.getByRole('button', { name: 'Follow recitation' })
      ).toHaveCount(0);
      const readerRestore = page.waitForRequest((request) => {
        const url = new URL(request.url());
        return (
          url.pathname === '/books/indopak' &&
          url.searchParams.get('limit') === '40' &&
          url.searchParams.get('atUuid') === String(readingUuidBeforeReload)
        );
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await readerRestore;
      await expect(
        page.locator(`[data-reading-ayah="${readingUuidBeforeReload}"]`).last()
      ).toBeInViewport();
      await expect(play).toBeVisible();
      await expect(reader).toHaveCSS('overflow-y', 'scroll');
      await expect(slider).toHaveAttribute('aria-valuenow', pausedPosition);
      await expect(media).toHaveCount(0);
      await activateTab(secondTab);
      await expect(play).toBeVisible();
      await expect(
        widget.getByText('Al-Fatihah', { exact: true })
      ).toBeAttached();
      await expect(media).toHaveCount(0);
      await activateTab(firstTab);
      await expect(slider).toHaveAttribute('aria-valuenow', pausedPosition);
      await play.click();
      await expect(media).toHaveAttribute('src', url(2));
      await expect(firstTab).toHaveAccessibleDescription(playingDescription);
      await expect(reader).toHaveCSS('overflow-y', 'scroll');
      await reader.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      const listeningScroll = await reader.evaluate(
        (element) => element.scrollTop
      );
      expect(listeningScroll).toBeGreaterThan(0);
      const nextRecitedAyah = page.locator('[data-reading-ayah="9"]').first();
      await expect(nextRecitedAyah).not.toBeInViewport();
      await media.evaluate((element: HTMLAudioElement) => {
        element.currentTime = 12;
      });
      await expect(goToAyah(2, 2)).toBeVisible();
      await expect(nextRecitedAyah).not.toBeInViewport();
      await expect(reader).toHaveJSProperty('scrollTop', listeningScroll);
      await expect(pause).toBeVisible();
      await page
        .getByRole('button', { name: 'Close book', exact: true })
        .click();
      await expect(widget).toHaveCount(0);
      await expect(
        page.getByRole('button', {
          name: `Playback controls for ${first.title}`,
        })
      ).toHaveCount(0);
      await expect(firstTab).toHaveAccessibleDescription('Suhuf');
    });

    test('Suhuf Quran reading settings label and save workspace preferences', async ({
      page,
    }, testInfo) => {
      testInfo.setTimeout(75_000);
      const recordingSets = [
        {
          id: '7',
          name: 'Mishary Rashid Alafasy',
          style: 'Murattal',
          qiraat: 'Hafs',
          beta: false,
        },
        {
          id: '1',
          name: 'Abdul Basit Abdus Samad',
          style: 'Mujawwad',
          qiraat: 'Hafs',
          beta: false,
        },
        {
          id: '2',
          name: 'Abdul Basit Abdus Samad',
          style: 'Murattal',
          qiraat: 'Hafs',
          beta: false,
        },
        {
          id: '174',
          name: 'Yasser ad-Dussary',
          style: 'Murattal',
          qiraat: 'Hafs',
          beta: true,
        },
      ];
      await mockAccount(page, {
        '/books/quran-recitations': recordingSets,
        '/suhuf/workspace-reading-settings': {
          _id: 'workspace-reading-settings',
          title: 'Quran study',
          config: {
            layout: { isSplit: true, splitRatio: [50, 50] },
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
                active: true,
                direction: 'left',
                fileType: 'reading',
                source: 'indopak',
              },
              {
                activeTabId: 'book:sahih',
                tabs: [
                  {
                    id: 'book:sahih',
                    fileType: 'reading',
                    source: 'sahih',
                  },
                ],
                active: false,
                direction: 'right',
                fileType: 'reading',
                source: 'sahih',
              },
            ],
          },
        },
        '/suhuf/workspace-reading-settings/config': {},
        '/books': [
          { uuid: 'indopak', label: 'The Quran' },
          { uuid: 'sahih', label: 'Sahih International' },
        ],
        '/books/quran-structure': {},
        '/books/surahs': [],
        '/books/juz': [],
        '/books/sahih': {
          anchorUuid: 1,
          data: [
            {
              _id: '1',
              uuid: 1,
              surahId: 'opening',
              ayahNumber: 1,
              content: { text: 'In the name of Allah.' },
            },
          ],
          hasNext: false,
        },
        '/books/indopak': {
          anchorUuid: 1,
          data: [
            {
              _id: '1',
              uuid: 1,
              surahId: 'opening',
              ayahNumber: 1,
              content: { text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
            },
          ],
          hasNext: false,
        },
      });
      let preferences = {};
      await page.route(
        'http://localhost:4005/suhuf/quran-reading-preferences?**',
        (route) => {
          if (route.request().method() === 'PATCH')
            preferences = route.request().postDataJSON();
          return route.fulfill({ json: preferences });
        }
      );
      await page.goto('/suhuf/workspace-reading-settings', {
        waitUntil: 'domcontentloaded',
      });
      const trigger = page
        .getByRole('banner')
        .getByRole('button', { name: 'Quran reading settings' });
      await expect(
        page.getByRole('button', { name: 'Quran reading settings' })
      ).toHaveCount(1);
      const dialog = page.getByRole('dialog', {
        name: 'Quran reading settings',
      });
      await trigger.click();
      await expect(
        dialog.getByText('This Suhuf', { exact: true })
      ).toBeVisible();
      await expect(dialog).toBeInViewport({ ratio: 1 });
      const save = dialog.getByRole('button', { name: 'Save settings' });
      const reciter = dialog.getByRole('combobox', { name: 'Reciter' });
      await expect(save).toBeDisabled();
      const fieldBackground =
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)';
      await expect(reciter).toHaveCSS('background-color', fieldBackground);
      await expect(save).toHaveCSS('background-color', fieldBackground);
      await expect(reciter).toHaveValue(/Mishary Rashid Alafasy.*Murattal/);
      await dialog.screenshot({
        path: testInfo.outputPath('workspace-reading-settings.png'),
      });
      await reciter.click();
      await expect(page.getByRole('option')).toHaveCount(recordingSets.length);
      await reciter.fill('Abdul Basit');
      await expect(page.getByRole('option')).toHaveCount(2);
      await expect(
        page.getByRole('option', { name: /Mujawwad/ })
      ).toBeVisible();
      await expect(
        page.getByRole('option', { name: /Murattal/ })
      ).toBeVisible();
      await page.screenshot({
        path: testInfo.outputPath('reciter-dropdown.png'),
      });
      await reciter.fill('no such recording');
      await expect(page.getByText('No matching reciters.')).toBeVisible();
      await reciter.fill('Yasser');
      const yasser = page.getByRole('option', { name: /Yasser ad-Dussary/ });
      await expect(yasser).toBeVisible();
      if (testInfo.project.use.hasTouch) {
        await yasser.tap();
      } else {
        await reciter.press('ArrowDown');
        await reciter.press('Enter');
      }
      await expect(reciter).toHaveValue(/Yasser ad-Dussary.*Murattal/);
      await dialog.getByLabel('Juz', { exact: true }).fill('#12767a');
      await save.click();
      await expect(dialog).toBeHidden();
      expect(preferences).toEqual({
        recordingSetId: '174',
        juz: '#12767a',
      });
      await expect(trigger).toBeFocused();
      expect(
        await trigger.evaluate((button) => button.matches(':focus-visible'))
      ).toBe(false);

      await trigger.press('Enter');
      await expect(reciter).toHaveValue(/Yasser ad-Dussary.*Murattal/);
      await expect(dialog.getByLabel('Juz', { exact: true })).toHaveValue(
        '#12767a'
      );
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(
        await trigger.evaluate((button) => button.matches(':focus-visible'))
      ).toBe(true);
    });

    test('Suhuf Quran and translation', async ({ page }, testInfo) => {
      testInfo.setTimeout(120_000);
      const panels = [
        {
          active: true,
          direction: 'left',
          fileType: 'reading',
          source: 'indopak',
          activeTabId: 'book:indopak',
          tabs: [
            { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
          ],
        },
        {
          active: false,
          direction: 'right',
          fileType: 'reading',
          source: 'sahih',
          activeTabId: 'book:sahih',
          tabs: [{ id: 'book:sahih', fileType: 'reading', source: 'sahih' }],
        },
      ];
      function reading(text: string) {
        return {
          anchorUuid: 1,
          data: [
            {
              _id: '1',
              uuid: 1,
              surahId: 'surah',
              surahStart: true,
              ayahNumber: 1,
              passage: {
                uuid: 1,
                ayahNumber: 1,
                divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
                starts: ['surah', 'juz', 'manzil', 'hizb', 'ruku'],
              },
              content: { text },
            },
          ],
          hasNext: false,
        };
      }
      await mockAccount(page, {
        '/suhuf/reading-test': {
          _id: 'reading-test',
          title: 'Reading test',
          createdAt: '2026-11-28T12:00:00Z',
          config: { layout: { isSplit: true, splitRatio: [50, 50] }, panels },
        },
        '/suhuf/reading-test/config': {},
        '/books': [
          { uuid: 'indopak', label: 'The Quran' },
          { uuid: 'sahih', label: 'Translation' },
        ],
        '/books/quran-structure': {},
        '/books/indopak': reading('ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ'),
        '/books/sahih': reading('All praise is for Allah, Lord of all worlds.'),
        '/books/surahs': [
          {
            _id: 'surah',
            uuid: 1,
            name: 'سُورَةُ ٱلْفَاتِحَةِ',
            transliteration: 'Al-Fatihah',
            meaning: 'The Opening',
            revelationPlace: 'mecca',
            totalAyat: 7,
          },
        ],
        '/books/juz': [],
      });
      await page.goto('/suhuf/reading-test');
      const layout = page.getByRole('group', { name: 'Workspace layout' });
      await expect(layout).toBeVisible({ timeout: 20_000 });
      const mobileHeader = (page.viewportSize()?.width ?? 0) < 768;
      const header = page.locator('[data-window-header]');
      const settings = header.getByRole('button', {
        name: 'Quran reading settings',
      });
      const maximize = header.getByRole('button', {
        name: 'Maximize reading area',
      });
      const settingsBox = (await settings.boundingBox())!;
      const maximizeBox = (await maximize.boundingBox())!;
      const layoutBoxes = await Promise.all(
        [
          'Toggle split',
          'Toggle sidebar',
          'Toggle bottom panel',
          'Toggle history sidebar',
        ].map(
          async (name) =>
            (await layout.getByRole('button', { name }).boundingBox())!
        )
      );
      const expectedGap = mobileHeader
        ? await maximize.evaluate((button) =>
            Number.parseFloat(getComputedStyle(button.parentElement!).columnGap)
          )
        : 4;
      expect(maximizeBox.x - settingsBox.x - settingsBox.width).toBeCloseTo(
        expectedGap
      );
      for (const [previous, next] of [
        [maximizeBox, layoutBoxes[0]],
        ...layoutBoxes.slice(1).map((box, index) => [layoutBoxes[index], box]),
      ])
        expect(next.x - previous.x - previous.width).toBeCloseTo(expectedGap);
      await expect(
        page.getByRole('button', { name: 'Maximize reading area' })
      ).toHaveCount(1);
      if (mobileHeader) {
        const headerBox = (await header.boundingBox())!;
        expect(headerBox.height).toBe(41);
        const frame = page.locator('[data-window-frame]');
        const frameBox = (await frame.boundingBox())!;
        const contentBox = (await frame
          .locator(':scope > :last-child')
          .boundingBox())!;
        expect(contentBox.y).toBeCloseTo(headerBox.y + headerBox.height);
        expect(contentBox.y + contentBox.height).toBeCloseTo(
          frameBox.y + frameBox.height
        );
        for (const [name, iconWidth] of [
          ['Window navigation', '24px'],
          ['Open search', '20px'],
          ['Toggle Dark Mode', '18px'],
          ['Minimize window', '22px'],
          ['Close window', '22px'],
          ['Quran reading settings', '22px'],
          ['Maximize reading area', '22px'],
          ['Toggle sidebar', '22px'],
          ['Toggle bottom panel', '22px'],
          ['Toggle history sidebar', '22px'],
          ['Toggle split', '22px'],
        ]) {
          const button = header.getByRole('button', { name, exact: true });
          await expect(button).toHaveCSS('height', '36px');
          await expect(button.locator('svg')).toHaveCSS('width', iconWidth);
          const buttonBox = (await button.boundingBox())!;
          expect(buttonBox.width).toBeCloseTo(settingsBox.width);
          expect(buttonBox.width).toBeGreaterThanOrEqual(23);
          expect(buttonBox.y).toBeCloseTo(headerBox.y + 2);
          await button.tap({ trial: true });
        }
        const search = page.getByPlaceholder('Search Muminbook');
        const searchTrigger = header.getByRole('button', {
          name: 'Open search',
        });
        const menuIcon = header
          .getByRole('button', { name: 'Window navigation' })
          .locator('svg');
        await expect(searchTrigger.locator('svg')).toHaveCSS(
          'color',
          await menuIcon.evaluate((icon) => getComputedStyle(icon).color)
        );
        await expect(search).toBeHidden();
        await searchTrigger.tap();
        await expect(search).toBeFocused();
        await expect(search).toHaveCSS('height', '36px');
        expect((await search.boundingBox())!.width).toBeGreaterThan(
          headerBox.width - 16
        );
        const dropdown = page.locator('#dropdown');
        await expect(dropdown).toBeVisible();
        const searchHeaderBox = (await header.boundingBox())!;
        expect((await dropdown.boundingBox())!.y).toBeGreaterThanOrEqual(
          searchHeaderBox.y + searchHeaderBox.height
        );
        await header.getByRole('button', { name: 'Close search' }).tap();
        await expect(dropdown).toBeHidden();
        await expect(searchTrigger).toBeVisible();
      }
      const toolbarToggle = page.getByRole('button', {
        name: 'Reading toolbars',
      });
      const layoutIcons = await Promise.all(
        [
          'Toggle sidebar',
          'Toggle bottom panel',
          'Toggle history sidebar',
          'Toggle split',
        ].map(async (name) => {
          const toggle = page.getByRole('button', { name, exact: true });
          if (!mobileHeader) await expect(toggle).toHaveCSS('width', '28px');
          await expect(toggle).toHaveCSS(
            'height',
            mobileHeader ? '36px' : '28px'
          );
          await expect(toggle).toHaveCSS(
            'background-color',
            'rgba(0, 0, 0, 0)'
          );
          const icon = toggle.locator('svg');
          await expect(icon).toBeVisible();
          return (await icon.boundingBox())!;
        })
      );
      for (const icon of layoutIcons) {
        expect(icon.width).toBe(mobileHeader ? 22 : 20);
        expect(icon.height).toBe(mobileHeader ? 22 : 20);
        expect(icon.y).toBeCloseTo(layoutIcons[0].y);
      }
      const bottomToggle = page.getByRole('button', {
        name: 'Toggle bottom panel',
      });
      const splitToggle = page.getByRole('button', { name: 'Toggle split' });
      const workspaceAction = page.getByRole('button', {
        name: 'Maximize bottom panel',
      });
      const matchingAction = mobileHeader
        ? header.getByRole('button', { name: 'Open search' })
        : workspaceAction;
      const defaultActionColor = await matchingAction.evaluate(
        (button) => getComputedStyle(button).color
      );
      await expect(bottomToggle).toHaveAttribute('aria-pressed', 'false');
      await expect(bottomToggle).toHaveCSS('color', defaultActionColor);
      await expect(splitToggle).toHaveAttribute('aria-pressed', 'true');
      if ((page.viewportSize()?.width ?? 0) >= 768) {
        await workspaceAction.hover();
        const hoverColor = await workspaceAction.evaluate(
          (button) => getComputedStyle(button).color
        );
        await expect(splitToggle).toHaveCSS('color', hoverColor);
        await expect(splitToggle).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await bottomToggle.hover();
        await expect(bottomToggle).toHaveCSS('color', hoverColor);
        await expect(bottomToggle).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await page.mouse.move(0, 0);
      }
      await page.mouse.move(0, 0);
      await expect(layout).toHaveScreenshot(`suhuf-layout-icons-${mode}.png`);
      await expect(toolbarToggle).toHaveCount(0);
      const search = page.getByPlaceholder('Search Muminbook');
      await expect(search).toHaveCSS('border-top-width', '1px');
      await expect(search).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
      await expect(
        page.getByRole('region', { name: 'Book text' }).first()
      ).toContainText('ٱلْحَمْدُ');
      if ((page.viewportSize()?.width ?? 0) >= 480) {
        await expect(
          page.getByText('All praise is for Allah, Lord of all worlds.')
        ).toBeVisible();
      }
      const bookBackground =
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)';
      for (const pane of ['Left pane', 'Right pane']) {
        const reader = page
          .getByRole('region', { name: pane })
          .getByRole('region', { name: 'Book text' });
        await expect
          .poll(() =>
            reader.evaluate((element) => {
              for (
                let current: Element | null = element;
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
          .toBe(bookBackground);
      }
      await screenshot(page, `suhuf-${mode}.png`);

      if ((page.viewportSize()?.width ?? 0) >= 480) {
        const notifications = page.getByText('Notifications', { exact: true });
        await notifications.hover();
        await expect(notifications.locator('..')).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await notifications.click();
        const menu = page
          .getByRole('menu')
          .filter({ hasText: 'Notification 1' });
        await expect(menu).toHaveCSS(
          'background-color',
          mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
        );
        const notification = menu.getByRole('menuitem', {
          name: 'Notification 2',
        });
        await notification.hover();
        await expect(notification).toHaveCSS(
          'background-color',
          mode === 'dark' ? 'rgb(59, 59, 59)' : 'rgb(215, 214, 214)'
        );
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
      }

      const optionsTrigger = page.getByRole('button', {
        name: 'Suhuf options',
      });
      if (mobileHeader) {
        expect((await optionsTrigger.boundingBox())!.width).toBeCloseTo(
          settingsBox.width
        );
      } else {
        await expect(optionsTrigger).toHaveCSS('width', '28px');
      }
      await expect(optionsTrigger).toHaveCSS(
        'height',
        mobileHeader ? '36px' : '28px'
      );
      await expect(optionsTrigger.locator('img')).toHaveCSS(
        'width',
        mobileHeader ? '22px' : '20px'
      );
      await expect(optionsTrigger.locator('svg')).toHaveCount(0);
      await optionsTrigger.click();
      const options = page.getByRole('dialog', { name: 'Suhuf options' });
      await expect(options).toHaveCSS('width', '200px');
      await expect(options).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
      );
      await expect(
        options.getByText('Reading test', { exact: true })
      ).toBeVisible();
      await expect(
        options.getByText('11/28/2026', { exact: true })
      ).toBeVisible();
      await expect(
        options.getByRole('button', { name: 'Add new Suhuf' })
      ).toHaveCSS('height', mobileHeader ? '32px' : '22px');
      const rename = options.getByRole('button', { name: 'Rename Suhuf' });
      await expect(rename).toHaveCSS('cursor', 'pointer');
      await rename.click();
      const titleInput = options.getByRole('textbox', { name: 'Suhuf title' });
      await expect(titleInput).toBeFocused();
      await expect(titleInput).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
      await expect(
        options.getByRole('button', { name: 'Confirm rename' })
      ).toHaveCSS('cursor', 'pointer');
      const cancel = options.getByRole('button', { name: 'Cancel rename' });
      await expect(cancel).toHaveCSS('cursor', 'pointer');
      await cancel.click();
      await expect(
        options.getByText('Reading test', { exact: true })
      ).toBeVisible();
      await optionsTrigger.click();
      await expect(options).toBeHidden();
      await expect(optionsTrigger).toHaveCSS('outline-style', 'none');

      const quranPane = page.getByRole('region', {
        name: 'Left pane',
        exact: true,
      });
      const quranText = quranPane.getByRole('region', { name: 'Book text' });
      const readingPanel = quranPane.getByRole('tabpanel');
      const chapterButton = quranPane.getByRole('button', {
        name: 'List',
        exact: true,
      });
      if (mobileHeader) {
        const move = quranPane.getByRole('button', {
          name: 'Move to other pane',
        });
        const about = quranPane.getByRole('button', {
          name: 'About this book',
        });
        await expect(move).toHaveCSS('width', '28px');
        const moveBox = (await move.boundingBox())!;
        const aboutBox = (await about.boundingBox())!;
        expect(aboutBox.x - moveBox.x - moveBox.width).toBeCloseTo(2);
        await expect(workspaceAction.locator('..')).toHaveCSS(
          'column-gap',
          '2px'
        );
      }
      await expect(readingPanel).toHaveCSS('padding-top', '0px');
      await expect(chapterButton.locator('..')).toHaveCSS(
        'border-bottom-left-radius',
        '4px'
      );
      const panelBox = (await readingPanel.boundingBox())!;
      const railBox = (await chapterButton.locator('..').boundingBox())!;
      expect(railBox.y - panelBox.y).toBeCloseTo(3);
      expect(
        panelBox.y + panelBox.height - railBox.y - railBox.height
      ).toBeCloseTo(3);
      const toolRail = quranPane.getByRole('navigation', {
        name: 'Reading tools',
      });
      for (const name of [
        'Add a comment',
        'Highlight text',
        'Increase text size',
        'Decrease text size',
      ]) {
        await expect(
          toolRail.getByRole('button', { name, exact: true })
        ).toBeVisible();
      }
      await expect(
        toolRail.getByRole('button', { name: /^Jump from Surah/ })
      ).toBeVisible();
      const selectText = toolRail.getByRole('button', { name: 'Select text' });
      await expect(selectText).toBeVisible();
      if (mobileHeader) {
        await expect(chapterButton).toHaveCSS('width', '28px');
        await expect(chapterButton).toHaveCSS('height', '30px');
        await expect(chapterButton.locator('svg')).toHaveCSS('width', '13px');
        await expect(selectText).toHaveCSS('width', '28px');
        await expect(selectText).toHaveCSS('height', '30px');
        await expect(selectText.locator('svg')).toHaveCSS('width', '13px');
        const comment = toolRail.getByRole('button', { name: 'Add a comment' });
        const selectBox = (await selectText.boundingBox())!;
        expect(
          (await comment.boundingBox())!.y - selectBox.y - selectBox.height
        ).toBeCloseTo(4);
        await expect(
          toolRail.getByRole('button', { name: /^Jump from Surah/ })
        ).toHaveCSS('height', '30px');
      }
      const toolRailBox = (await toolRail.boundingBox())!;
      const toolButtonBox = (await selectText.boundingBox())!;
      const chapterButtonBox = (await chapterButton.boundingBox())!;
      expect(toolRailBox.width).toBeCloseTo(railBox.width);
      expect(toolRailBox.y).toBeCloseTo(railBox.y);
      expect(toolRailBox.height).toBeLessThan(railBox.height);
      expect(toolButtonBox.height).toBeCloseTo(chapterButtonBox.height);
      expect(toolButtonBox.y - toolRailBox.y).toBeCloseTo(
        chapterButtonBox.y - railBox.y
      );
      await expect(toolRail).toHaveScreenshot(
        `suhuf-reading-tools-${mode}.png`
      );
      const before = (await quranText.boundingBox())!;
      await expect(quranText).toHaveAttribute('dir', 'rtl');
      await chapterButton.click();
      const bookSidebar = quranPane.getByRole('region', {
        name: 'Book sidebar',
      });
      await expect(bookSidebar).toBeVisible();
      await expect(bookSidebar.getByText('1. Al-Fatihah')).toBeVisible();
      await expect(bookSidebar.getByText('1. Al-Fatihah')).toHaveCSS(
        'font-size',
        mobileHeader ? '10px' : '13px'
      );
      expect((await bookSidebar.boundingBox())!.width).toBeCloseTo(
        mobileHeader ? 160 : 240
      );
      expect(
        (await bookSidebar.getByRole('listitem').first().boundingBox())!.height
      ).toBeCloseTo(mobileHeader ? 50 : 64);
      await expect(quranPane.getByRole('separator')).toHaveCount(0);
      await expect(bookSidebar).toHaveCSS('border-right-width', '1px');
      await expect(bookSidebar).toHaveCSS(
        'border-right-color',
        mode === 'dark' ? 'rgb(63, 63, 63)' : 'rgb(214, 214, 214)'
      );
      await page.mouse.move(0, 0);
      await expect(bookSidebar).toHaveScreenshot(
        `suhuf-book-drawer-${mode}.png`
      );
      const list = bookSidebar.locator('.suhuf-scrollbar').last();
      const listBox = (await list.boundingBox())!;
      const drawerBox = (await bookSidebar.boundingBox())!;
      expect(
        drawerBox.x + drawerBox.width - listBox.x - listBox.width
      ).toBeCloseTo(1);
      const filter = bookSidebar.getByRole('button', {
        name: 'Filter Quran divisions',
      });
      const searchBox = (await bookSidebar
        .getByPlaceholder('Search surahs')
        .boundingBox())!;
      const filterBox = (await filter.boundingBox())!;
      expect(filterBox.height).toBe(searchBox.height);
      expect(filterBox.y).toBeCloseTo(searchBox.y);
      expect(filterBox.x - searchBox.x - searchBox.width).toBeCloseTo(4);
      expect(
        drawerBox.x + drawerBox.width - filterBox.x - filterBox.width - 1
      ).toBeCloseTo(4);
      await filter.click();
      const filterMenu = page.getByRole('dialog', {
        name: 'Filter Quran divisions',
      });
      await expect(filterMenu).toBeVisible();
      await expect(filterMenu).toHaveCSS('width', '96px');
      await expect(filterMenu).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
      );
      await expect(filterMenu).toHaveCSS('border-right-width', '1px');
      await expect(filterMenu.getByText('Filter By')).toHaveCount(0);
      await expect(
        filterMenu.getByRole('radio', { name: 'Surah' })
      ).toBeChecked();
      const indicators = filterMenu.locator('[data-part="item-control"]');
      await expect(indicators.first()).toHaveCSS(
        'background-color',
        'rgb(39, 166, 159)'
      );
      await expect(indicators.nth(1)).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
      const menuBox = (await filterMenu.boundingBox())!;
      expect(
        Math.abs(menuBox.x - filterBox.x - filterBox.width - 2)
      ).toBeLessThan(1);
      await expect(filterMenu).toHaveScreenshot(
        `suhuf-division-filter-${mode}.png`
      );
      await page.keyboard.press('Escape');
      await expect(filterMenu).toBeHidden();
      await expect(filter).toBeFocused();
      const after = (await quranText.boundingBox())!;
      const drawer = (await bookSidebar.boundingBox())!;
      expect(after.x).toBeCloseTo(before.x);
      expect(after.width).toBeCloseTo(before.width);
      expect(drawer.x).toBeGreaterThanOrEqual(after.x - 4);
      expect(drawer.x + drawer.width).toBeLessThanOrEqual(
        after.x + after.width + 0.01
      );
      await chapterButton.click();
      await expect(bookSidebar).toBeHidden();
      await expect(
        quranText.locator('[data-reading-text]').first()
      ).toBeVisible();
      const toolbars = page.getByRole('navigation', { name: 'Reading tools' });
      await expect(toolbars).toHaveCount(2);
      await maximize.click();
      await expect(toolbarToggle).toHaveAttribute('aria-pressed', 'false');
      await expect(toolbars).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'List', exact: true })
      ).toHaveCount(0);
      await expect(page.getByRole('region', { name: 'Book text' })).toHaveCount(
        2
      );
      await toolbarToggle.click();
      await expect(toolbars).toHaveCount(2);
      await toolbarToggle.click();
      await expect(toolbars).toHaveCount(0);
      await page.getByRole('button', { name: 'Restore workspace' }).click();
      await expect(toolbarToggle).toHaveCount(0);
      await expect(toolbars).toHaveCount(2);
      const splitResize = page.getByRole('separator', {
        name: 'Resize workspace split',
      });
      await splitResize.press('Home');
      await expectSuhufPaneHeader(page, 'Left pane');
      await expect(settings).toBeInViewport({ ratio: 1 });
      await splitResize.press('End');
      await expectSuhufPaneHeader(page, 'Right pane');
      if (mobileHeader) {
        await page.setViewportSize({ ...page.viewportSize()!, width: 320 });
        await expect(header).toHaveCSS('height', '41px');
        const close = header.getByRole('button', { name: 'Close window' });
        await expect(close).toBeInViewport({ ratio: 1 });
        expect((await close.boundingBox())!.width).toBeGreaterThanOrEqual(20);
        await header
          .getByRole('button', { name: 'Open search' })
          .tap({ trial: true });
      }
    });

    test('Family Tree', async ({ page }, testInfo) => {
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'adam',
            uuid: 'adam',
            islamicName: 'Adam',
            arabicName: 'آدم',
            parents: [],
            lineages: [],
          },
          {
            _id: 'idris',
            uuid: 'idris',
            islamicName: 'Idris',
            arabicName: 'إدريس',
            parents: ['adam'],
            lineages: [],
          },
        ],
      });
      await page.goto('/features/family-tree');
      await expect(page.getByText('Idris', { exact: true })).toBeVisible();
      const sidebar = page.getByRole('complementary', {
        name: 'Features navigation',
      });
      const familyTreeLabel = sidebar.getByText('Family Tree', { exact: true });
      const appsLabel = sidebar.getByText('Apps', { exact: true });
      const appsIcon = appsLabel.locator('..').locator('svg');
      await expect(familyTreeLabel).toBeVisible();
      await expect(appsLabel).toBeVisible();

      if (testInfo.project.name === 'desktop') {
        const familyTreeIcon = familyTreeLabel.locator('..').locator('svg');
        await expect(appsIcon).toBeVisible();
        await expect(appsIcon).toHaveCSS(
          'fill',
          await appsLabel.evaluate((label) => getComputedStyle(label).color)
        );
        await expect(familyTreeIcon).toHaveCSS(
          'fill',
          await familyTreeLabel.evaluate(
            (label) => getComputedStyle(label).color
          )
        );
      } else {
        await expect(appsIcon).toHaveCount(0);
      }
      const tree = (await page.locator('.react-flow__renderer').boundingBox())!;
      const content = (await page
        .getByRole('region', { name: 'Features content' })
        .boundingBox())!;
      const flow = (await page.locator('.react-flow').boundingBox())!;
      expect(flow).toEqual(content);
      expect(tree).toEqual(content);
      await expect(page.locator('.react-flow__background')).toHaveCount(0);
      const credit = page.getByRole('link', { name: 'React Flow attribution' });
      await expect(credit).toBeVisible();
      const creditBounds = (await credit.boundingBox())!;
      expect(creditBounds.y + creditBounds.height).toBeLessThanOrEqual(
        content.y + content.height
      );
      await expect(credit).toBeInViewport();
      expect(
        await credit.evaluate(
          (link, point) => {
            const element = document.elementFromPoint(point.x, point.y);
            return element !== null && link.contains(element);
          },
          {
            x: creditBounds.x + creditBounds.width / 2,
            y: creditBounds.y + creditBounds.height / 2,
          }
        )
      ).toBe(true);
      await screenshot(page, `family-tree-${mode}.png`);
      const zoomIn = page.getByRole('button', { name: 'Zoom In', exact: true });
      const zoomOut = page.getByRole('button', {
        name: 'Zoom Out',
        exact: true,
      });
      await zoomOut.click();
      await expect(zoomIn).toBeEnabled();
      await zoomOut.press('Shift+Tab');
      await expect(zoomIn).toBeFocused();
      const zoomTooltip = page.getByRole('tooltip', {
        name: 'Zoom In',
        exact: true,
      });
      await expect(zoomTooltip).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)'
      );
      await page.keyboard.press('Escape');
      await expect(zoomTooltip).toBeHidden();
      const treeNode = page
        .locator('.react-flow__node')
        .filter({ hasText: 'Idris' });
      await expect(treeNode).toHaveClass(/\bdraggable\b/);
      await expect(treeNode.locator('.react-flow__handle')).toHaveCount(1);
      await expect(
        treeNode.locator('.react-flow__handle.connectable')
      ).toHaveCount(0);
      await expect(page.locator('.react-flow__edge-path')).toHaveCount(1);
      await treeNode.focus();
      await expect(treeNode).toBeFocused();
      await page.keyboard.press('Control+k');
      const banner = page.getByRole('banner');
      const search = banner.getByPlaceholder('Search Muminbook');
      await expect(search).toBeFocused();
      if (testInfo.project.name === 'mobile') {
        expect((await search.boundingBox())!.width).toBeGreaterThan(
          page.viewportSize()!.width - 32
        );
        const closeSearch = banner.getByRole('button', {
          name: 'Close search',
        });
        await expect(closeSearch).toBeVisible();
        await closeSearch.click();
        await expect(search).toBeHidden();
        await banner.getByRole('button', { name: 'Open search' }).click();
        await expect(search).toBeFocused();
        await expect(closeSearch).toBeVisible();
      }
    });

    test('Family Tree reference dialogs fit and preserve the canvas', async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await mockNunitoSans(page);
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'muhammad',
            uuid: 'muhammad',
            islamicName: 'Muhammad',
            arabicName: 'محمد',
            parents: [],
            lineages: [],
          },
        ],
        '/books/surahs': [...surahsApi].reverse(),
      });
      await page.goto('/features/family-tree', {
        waitUntil: 'domcontentloaded',
      });
      const tree = page.locator('.react-flow');
      const viewport = tree.locator('.react-flow__viewport');
      const search = page.getByRole('textbox', { name: 'Search Family Tree' });
      await expect(search).toBeVisible();
      const canvas = (await tree.boundingBox())!;
      const searchBox = (await search.boundingBox())!;
      expect(
        Math.abs(
          searchBox.x + searchBox.width / 2 - (canvas.x + canvas.width / 2)
        )
      ).toBeLessThan(2);
      const transform = await viewport.evaluate((node) => node.style.transform);
      const navbar = (await page.getByRole('banner').boundingBox())!;

      const surahs = page.getByRole('button', { name: 'Surahs', exact: true });
      const [surahsBox, prophetsBox, legendBox, namesBox] = await Promise.all([
        surahs.boundingBox(),
        page
          .getByRole('button', { name: 'Prophets', exact: true })
          .boundingBox(),
        page.getByRole('button', { name: 'Legend', exact: true }).boundingBox(),
        page
          .getByRole('button', { name: 'Other names', exact: true })
          .boundingBox(),
      ]);
      expect(Math.abs(surahsBox!.x - legendBox!.x)).toBeLessThan(1);
      expect(
        Math.abs(
          prophetsBox!.x + prophetsBox!.width - namesBox!.x - namesBox!.width
        )
      ).toBeLessThan(1);
      expect(searchBox.x).toBeGreaterThan(surahsBox!.x + surahsBox!.width);
      expect(searchBox.x + searchBox.width).toBeLessThan(prophetsBox!.x);
      if (page.viewportSize()!.width < 768) {
        await search.click();
        await expect(surahs).toBeHidden();
        await expect(
          page.getByRole('button', { name: 'Prophets', exact: true })
        ).toBeHidden();
        await expect
          .poll(async () => (await search.boundingBox())!.width)
          .toBeGreaterThan(canvas.width - 35);
        await page.getByRole('button', { name: 'Close search' }).click();
        await expect(surahs).toBeVisible();
      }
      await surahs.focus();
      await page.keyboard.press('Enter');
      const tableDialog = page.getByRole('dialog', { name: 'Surahs' });
      const compactSurahTable = page.viewportSize()!.width < 768;
      const openColumn = tableDialog.getByRole('columnheader', {
        name: compactSurahTable ? 'Open' : 'Open in Suhuf',
        exact: true,
      });
      await expect(openColumn).toBeVisible();
      await expect(tableDialog.getByRole('columnheader')).toHaveCount(
        compactSurahTable ? 3 : 4
      );
      const surahList = tableDialog.getByRole('region', { name: 'Surah list' });
      if (compactSurahTable) {
        const bodyRow = tableDialog.getByRole('row').nth(1);
        await expect(
          bodyRow.getByText('The Opening', { exact: true })
        ).toBeVisible();
        const action = bodyRow.getByRole('button', {
          name: 'Open Al-Faatiha in Suhuf',
        });
        await expect(action).toBeInViewport();
        const listBox = (await surahList.boundingBox())!;
        const openBox = (await openColumn.boundingBox())!;
        expect(
          Math.abs(openBox.x + openBox.width - listBox.x - listBox.width)
        ).toBeLessThan(16);
        await expect
          .poll(() =>
            surahList.evaluate((list) => list.scrollWidth - list.clientWidth)
          )
          .toBe(0);
      }
      await expect(tableDialog.getByRole('row').nth(1)).toContainText(
        'Al-Faatiha'
      );
      await expect(
        tableDialog.getByRole('row').nth(1).getByText('Meccan')
      ).toBeVisible();
      await expect(
        tableDialog.getByRole('row').nth(2).getByText('Medinan')
      ).toBeVisible();
      await expect(tableDialog.getByRole('table')).toHaveAttribute(
        'aria-rowcount',
        '115'
      );
      const dialogBox = (await tableDialog.boundingBox())!;
      const { width, height } = page.viewportSize()!;
      expect(
        Math.abs(dialogBox.x + dialogBox.width / 2 - width / 2)
      ).toBeLessThan(2);
      expect(dialogBox.y).toBeGreaterThanOrEqual(navbar.y + navbar.height);
      expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(height + 1);
      if (width < 480)
        expect(dialogBox.height).toBeGreaterThanOrEqual(
          height - navbar.height - 2
        );
      const closeSurahs = tableDialog.getByRole('button', {
        name: 'Close Surahs',
      });
      await closeSurahs.click({ trial: true });
      await reviewScreenshot(page, `family-tree-surahs-${mode}.png`);
      await expect(tableDialog.getByText('114 surahs')).toBeVisible();
      await expect(
        tableDialog.getByRole('button', { name: 'Next' })
      ).toHaveCount(0);
      expect(await tableDialog.getByRole('row').count()).toBeLessThan(114);
      await surahList.press('End');
      await expect(
        tableDialog.locator('tr[aria-rowindex="115"]')
      ).toBeInViewport();
      const surahSearch = tableDialog.getByRole('textbox', {
        name: 'Search surahs',
      });
      await surahSearch.fill('البقرة');
      await expect(tableDialog.getByRole('row')).toHaveCount(2);
      await expect(tableDialog.getByRole('row').nth(1)).toContainText(
        'Al-Baqara'
      );
      await surahSearch.fill('unmatched');
      await expect(tableDialog.getByRole('status')).toHaveText(
        'No matching surahs.'
      );
      await page.keyboard.press('Escape');
      await expect(tableDialog).toBeHidden();
      await expect(surahs).toBeFocused();

      const card = tree.getByRole('button', { name: 'About Muhammad' });
      await card.click();
      const prophets = page.getByRole('dialog', { name: 'Prophets' });
      await expect(
        prophets.getByRole('button', { name: /Muhammad/ })
      ).toHaveAttribute('aria-expanded', 'true');
      await expect(
        prophets.getByRole('link', { name: '33:40' })
      ).toHaveAttribute('href', 'https://quran.com/33/40');
      await reviewScreenshot(page, `family-tree-prophets-${mode}.png`);
      await prophets
        .getByRole('textbox', { name: 'Search prophets' })
        .fill('Abraham');
      const ibrahim = prophets.getByRole('button', { name: /Ibrahim/ });
      await ibrahim.click();
      await expect(ibrahim).toHaveAttribute('aria-expanded', 'true');
      await expect(
        prophets.getByRole('link', { name: /Ibn Kathir/ })
      ).toBeVisible();
      await prophets.getByRole('textbox', { name: 'Search prophets' }).fill('');
      await expect(ibrahim).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(prophets).toBeHidden();
      await expect(card).toBeFocused();

      await page.getByRole('button', { name: 'Prophets', exact: true }).click();
      const firstProphet = prophets.getByRole('button', { name: /Adam/ });
      await expect(firstProphet).toHaveAttribute('aria-expanded', 'true');
      const prophetList = prophets.getByRole('region', {
        name: 'Browse prophets',
      });
      await prophetList.evaluate((list) => list.scrollTo({ top: 440 }));
      await expect(ibrahim).toBeInViewport();
      const headingTop = (await ibrahim.boundingBox())!.y;
      await ibrahim.click();
      await expect(ibrahim).toHaveAttribute('aria-expanded', 'true');
      await expect(firstProphet).toHaveAttribute('aria-expanded', 'false');
      expect(
        Math.abs((await ibrahim.boundingBox())!.y - headingTop)
      ).toBeLessThan(5);
      await expect(ibrahim).toBeInViewport();
      await page.keyboard.press('Escape');
      await expect(prophets).toBeHidden();

      await page.getByRole('button', { name: 'Legend', exact: true }).click();
      const legend = page.getByRole('dialog', { name: 'Legend' });
      await expect(legend.getByText('Indirect lineage')).toBeVisible();
      for (const label of [
        'Archprophet & Messenger',
        'Prophet & Messenger',
        'Prophet',
      ]) {
        await expect(legend.getByText(label, { exact: true })).toBeVisible();
      }
      await expect(legend.getByText('Meccan')).toBeVisible();
      await expect(legend.getByText('Medinan')).toBeVisible();
      await reviewScreenshot(page, `family-tree-legend-${mode}.png`);
      const info = legend.getByRole('button', {
        name: 'About prophet card categories',
      });
      await info.click();
      const frameInfo = legend.getByRole('dialog', {
        name: 'Prophet and messenger',
      });
      await expect(
        frameInfo.getByRole('link', { name: 'Quran 46:35' })
      ).toBeInViewport();
      await page.keyboard.press('Escape');
      await expect(frameInfo).toBeHidden();
      await expect(info).toBeFocused();
      await legend.getByRole('button', { name: 'Close Legend' }).click();
      await expect(legend).toBeHidden();

      await page
        .getByRole('button', { name: 'Other names', exact: true })
        .click();
      const names = page.getByRole('dialog', { name: 'Other names' });
      const namesList = names.getByRole('region', {
        name: 'Browse other names',
      });
      await expect(namesList.getByRole('button').first()).toBeInViewport();
      await namesList.press('End');
      await expect(namesList.getByRole('button').last()).toBeInViewport();
      await names
        .getByRole('textbox', { name: 'Search other names' })
        .fill('نكير');
      await names.getByRole('button', { name: /Munkar and Nakir/ }).click();
      await expect(
        names.getByRole('link', { name: /Tirmidhi 1071/ })
      ).toHaveAttribute('href', 'https://sunnah.com/tirmidhi:1071');
      await expect(
        names.getByRole('button', { name: 'Show on tree' })
      ).toHaveCount(0);
      await reviewScreenshot(page, `family-tree-other-names-${mode}.png`);
      await page.keyboard.press('Escape');
      await expect(names).toBeHidden();
      expect(await viewport.evaluate((node) => node.style.transform)).toBe(
        transform
      );
      await card.click();
      await prophets.getByRole('button', { name: 'Show on tree' }).click();
      await expect(prophets).toBeHidden();
      await expect
        .poll(() => viewport.evaluate((node) => node.style.transform))
        .not.toBe(transform);
    });

    test('Family Tree opens the selected surah and the cited ayah in Suhuf', async ({
      page,
    }) => {
      const suhufId = '616161616161616161616161';
      const surahs = [
        {
          _id: '2',
          uuid: 2,
          name: 'البقرة',
          transliteration: 'Al-Baqarah',
          meaning: 'The Cow',
          totalAyat: 286,
        },
        {
          _id: '1',
          uuid: 1,
          name: 'الفاتحة',
          transliteration: 'Al-Fatihah',
          meaning: 'The Opening',
          totalAyat: 7,
        },
      ];
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'adam',
            uuid: 'adam',
            islamicName: 'Adam',
            parents: [],
            lineages: [],
          },
        ],
        '/books/surahs': surahs,
        [`/suhuf/${suhufId}`]: { _id: suhufId, title: 'Quran', config: {} },
      });
      let loadAttempts = 0;
      await page.route('http://localhost:4005/books/surahs', (route) => {
        loadAttempts++;
        return loadAttempts === 1
          ? route.fulfill({ status: 503, json: { message: 'Unavailable' } })
          : route.fulfill({ json: surahs });
      });
      const opened: Array<ReturnType<typeof openSourceSchema.parse>> = [];
      await page.route('http://localhost:4005/suhuf/open', (route) => {
        const source = openSourceSchema.parse(route.request().postDataJSON());
        opened.push(source);
        return route.fulfill({ json: { suhufId, existing: false } });
      });

      await page.goto('/features/family-tree');
      await page.getByRole('button', { name: 'Surahs', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Surahs' });
      await dialog.getByRole('button', { name: 'Retry loading page' }).click();
      await dialog
        .getByRole('button', { name: 'Open Al-Baqarah in Suhuf' })
        .click();
      await expect(page).toHaveURL(new RegExp(`/suhuf/${suhufId}$`));
      expect(opened[0]).toEqual({
        kind: 'book',
        source: 'indopak',
        name: 'Al-Baqarah',
        division: { divisionType: 'surah', divisionNumber: 2 },
      });
      await page.goBack();
      await expect(dialog).toBeHidden();
      await page.getByRole('button', { name: 'Prophets', exact: true }).click();
      await page.getByRole('button', { name: 'Read 2:30–39 in Suhuf' }).click();
      await expect(page).toHaveURL(new RegExp(`/suhuf/${suhufId}$`));
      expect(opened[1]).toMatchObject({
        kind: 'book',
        source: 'indopak',
        division: { divisionType: 'surah', divisionNumber: 2 },
        ayahUuid: 37,
      });
    });

    test('Family Tree lineage connectors align with their cards', async ({
      page,
      hasTouch,
    }) => {
      test.setTimeout(60_000);
      const members = familyTreeApi.map(
        ({ id, parents, lineages, ...member }) => ({
          ...member,
          _id: id,
          parents: parents ? [parents].flat() : [],
          lineages: lineages ? [lineages].flat() : [],
        })
      );
      await mockAccount(page, { '/family-tree': members });
      await page.goto('/features/family-tree', {
        waitUntil: 'domcontentloaded',
      });
      const tree = page.locator('.react-flow');
      await expect(tree.getByRole('button', { name: 'Fit View' })).toBeVisible({
        timeout: 15_000,
      });
      await expect(
        tree.getByRole('button', { name: /^About Muhammad/ })
      ).toBeInViewport();
      await reviewScreenshot(page, `family-tree-opening-branch-${mode}.png`);
      await tree.getByRole('button', { name: 'Fit View' }).click();
      await expect(tree.locator('.react-flow__edge-path')).toHaveCount(
        members.reduce((count, member) => count + member.parents.length, 0)
      );
      const [adam, searchField] = await Promise.all([
        tree
          .getByRole('button', { name: 'About Adam', exact: true })
          .boundingBox(),
        tree.getByRole('textbox', { name: 'Search Family Tree' }).boundingBox(),
      ]);
      expect(adam!.y).toBeGreaterThan(searchField!.y + searchField!.height);
      await page.evaluate(() => document.fonts.ready);

      const memberIds = Object.fromEntries(
        members.map(({ uuid, _id }) => [uuid, _id])
      );
      if (!hasTouch) {
        for (const [uuid, category] of [
          ['muhammad', 'Archprophet & Messenger'],
          ['adam', 'Prophet & Messenger'],
          ['idris', 'Prophet'],
        ]) {
          const card = tree
            .locator(`[data-id="${memberIds[uuid]}"]`)
            .getByRole('button');
          await card.hover();
          const tooltip = page.getByRole('tooltip', {
            name: category,
            exact: true,
          });
          await expect(tooltip).toBeVisible();
          await expect(card).toHaveAccessibleDescription(category);
          await page.keyboard.press('Escape');
          await expect(tooltip).toBeHidden();
        }
        const adamNode = tree.locator(`[data-id="${memberIds.adam}"]`);
        await adamNode.focus();
        await page.keyboard.press('Tab');
        const adamCard = adamNode.getByRole('button', { name: 'About Adam' });
        await expect(adamCard).toBeFocused();
        await expect(
          page.getByRole('tooltip', {
            name: 'Prophet & Messenger',
            exact: true,
          })
        ).toBeVisible();
        await page.keyboard.press('Escape');
      }
      const frameSizes = await tree
        .locator('[data-prophet-card]:not([data-featured-prophet])')
        .evaluateAll((cards) => {
          const sizes: Record<string, Set<string>> = {};
          for (const card of cards) {
            const { width, height, borderRadius } = getComputedStyle(card);
            (sizes[(card as HTMLElement).dataset.prophetCard!] ??=
              new Set()).add(`${width} × ${height} · ${borderRadius}`);
          }
          return Object.fromEntries(
            Object.entries(sizes).map(([tone, dimensions]) => [
              tone,
              [...dimensions],
            ])
          );
        });
      expect(frameSizes).toEqual({
        gold: ['134px × 62px · 0px'],
        red: ['120px × 54px · 0px'],
        green: ['120px × 54px · 0px'],
      });
      const featured = tree.locator('[data-featured-prophet]');
      await expect(featured).toHaveCSS('width', '168px');
      await expect(featured).toHaveCSS('height', '68px');
      const artwork = tree.locator('[data-frame-calligraphy]');
      await expect(artwork).toHaveCount(25);
      await expect
        .poll(() =>
          artwork.evaluateAll((images) =>
            images.every(
              (image) =>
                image instanceof HTMLImageElement &&
                image.currentSrc.endsWith('.svg') &&
                image.complete &&
                image.naturalWidth > 0
            )
          )
        )
        .toBe(true);
      await expect(
        tree.locator(`[data-id="${memberIds.ilyas}"] [data-frame-calligraphy]`)
      ).toHaveAttribute('src', '/images/family-tree/calligraphy/ilyas.svg');
      await expect(
        tree.locator(`[data-id="${memberIds.ilyas}"] p[lang="ar"]`)
      ).toHaveText('إلياس');
      const sulayman = tree.locator(
        `[data-id="${memberIds.sulayman}"] .family-tree-islamic-name`
      );
      expect(
        await sulayman.evaluate((label) => {
          const range = document.createRange();
          range.selectNodeContents(label);
          return range.getClientRects().length;
        })
      ).toBe(1);
      const pathFor = (parent: string, child: string) =>
        tree.locator(
          `[data-id="e${memberIds[parent]}-${memberIds[child]}"] .react-flow__edge-path`
        );
      const unrelatedLine = (await pathFor('abutalib', 'ali').boundingBox())!;
      const featuredCard = (await featured.boundingBox())!;
      const zoom = featuredCard.width / 168;
      expect(
        featuredCard.x - unrelatedLine.x - unrelatedLine.width
      ).toBeGreaterThanOrEqual(zoom * 16);
      for (const [parent, child] of [
        ['dawud', 'sulayman'],
        ['sarah', 'ishaq'],
        ['zakariya', 'yahya'],
        ['zakariya', 'alisbat'],
        ['ilyas_2', 'mudrikah'],
        ['fihr', 'qurayshtribe'],
      ]) {
        const straight = await pathFor(parent, child).evaluate(
          (path: SVGPathElement) => {
            const length = path.getTotalLength();
            const from = path.getPointAtLength(0);
            const to = path.getPointAtLength(length);
            return (
              (from.x === to.x || from.y === to.y) &&
              Math.abs(length - Math.hypot(to.x - from.x, to.y - from.y)) < 0.01
            );
          }
        );
        expect(straight, `${parent} → ${child}`).toBe(true);
      }
      await expect(pathFor('harun', 'zakariya')).toHaveCSS(
        'stroke-linecap',
        'round'
      );
      await expect(pathFor('harun', 'zakariya')).toHaveCSS(
        'stroke-dasharray',
        '0.1px, 5.5px'
      );
      await expect(pathFor('ali', 'fatimah')).toHaveCSS(
        'stroke-width',
        '2.2px'
      );
      const nearbyLineIds = [
        `e${memberIds.ali}-${memberIds.husayn}`,
        `e${memberIds.muhammad}-${memberIds.fatimah}`,
      ];
      const sharesPath = await pathFor('ali', 'fatimah').evaluate(
        (dotted: SVGPathElement, ids) => {
          const points = (path: SVGPathElement) =>
            Array.from({ length: Math.ceil(path.getTotalLength()) }, (_, at) =>
              path.getPointAtLength(at)
            );
          const directPoints = ids.flatMap((id) =>
            points(document.getElementById(id) as unknown as SVGPathElement)
          );
          return points(dotted).some((point) =>
            directPoints.some(
              (direct) => Math.hypot(point.x - direct.x, point.y - direct.y) < 2
            )
          );
        },
        nearbyLineIds
      );
      expect(sharesPath).toBe(false);

      const layout = await tree.evaluate((canvas) => {
        const viewport = canvas.querySelector('.react-flow__viewport')!;
        const origin = viewport.getBoundingClientRect();
        const zoom = new DOMMatrix(getComputedStyle(viewport).transform).a;
        const bounds = Array.from(
          canvas.querySelectorAll<HTMLElement>('.react-flow__node')
        ).map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            id: node.dataset.id,
            left: (rect.left - origin.left) / zoom,
            top: (rect.top - origin.top) / zoom,
            right: (rect.right - origin.left) / zoom,
            bottom: (rect.bottom - origin.top) / zoom,
          };
        });
        const touching = bounds.flatMap((node, index) =>
          bounds
            .slice(index + 1)
            .filter(
              (other) =>
                node.left < other.right + 8 &&
                node.right + 8 > other.left &&
                node.top < other.bottom + 8 &&
                node.bottom + 8 > other.top
            )
            .map((other) => `${node.id} is too close to ${other.id}`)
        );
        const overlaps = Array.from(
          canvas.querySelectorAll<SVGPathElement>('.react-flow__edge-path')
        ).flatMap((path) => {
          const id =
            path.closest<SVGGElement>('.react-flow__edge')?.dataset.id ?? '';
          const [parent, child] = id.slice(1).split('-');
          const unrelated = bounds.filter(
            (node) => node.id !== parent && node.id !== child
          );
          const crossed = new Set<string | undefined>();
          for (
            let at = 0, length = path.getTotalLength();
            at <= length;
            at += 2
          ) {
            const point = path.getPointAtLength(at);
            for (const node of unrelated) {
              if (
                point.x > node.left + 2 &&
                point.x < node.right - 2 &&
                point.y > node.top + 2 &&
                point.y < node.bottom - 2
              )
                crossed.add(node.id);
            }
          }
          return [...crossed].map((node) => `${id} crosses ${node}`);
        });
        return { touching, overlaps };
      });
      expect(layout).toEqual({ touching: [], overlaps: [] });
      await reviewScreenshot(page, `family-tree-lineage-${mode}.png`);
    });

    test('Family Tree cards contain all names with enlarged text', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'yahya',
            uuid: 'yahya',
            biblicalName: 'John the Baptist',
            islamicName: 'Yahya',
            arabicName: 'يحيى',
            parents: [],
            lineages: [],
          },
        ],
      });
      await page.goto('/features/family-tree');
      const label = page.locator('[data-id="yahya"] .family-tree-node-label');
      await expect(label).toBeInViewport();
      await expect(label.locator('p')).toHaveText([
        'John the Baptist',
        'Yahya',
        'يحيى',
      ]);
      await page.evaluate(() => document.fonts.ready);

      const expectNamesToFit = () =>
        expect
          .poll(() =>
            label.evaluate((element) => {
              const card = element.parentElement!.getBoundingClientRect();
              const column = element.getBoundingClientRect();
              const artworkColumn = element.previousElementSibling!;
              const artwork = artworkColumn.getBoundingClientRect();
              const frame = artworkColumn.querySelector(
                '[data-frame-ornament]'
              )!;
              const contains = (outer: DOMRect, inner: DOMRect) =>
                inner.left >= outer.left - 1 &&
                inner.right <= outer.right + 1 &&
                inner.top >= outer.top - 1 &&
                inner.bottom <= outer.bottom + 1;
              const range = document.createRange();
              return {
                labelFits: contains(card, column),
                artworkFits:
                  contains(card, artwork) && artwork.right <= column.left + 1,
                frameFillsArtwork:
                  contains(artwork, frame.getBoundingClientRect()) &&
                  contains(frame.getBoundingClientRect(), artwork) &&
                  Math.abs(artwork.height - card.height) < 1,
                namesFit: Array.from(element.querySelectorAll('p')).every(
                  (name) => {
                    range.selectNodeContents(name);
                    const lines = Array.from(range.getClientRects());
                    return (
                      lines.length > 0 &&
                      lines.every((line) => contains(column, line))
                    );
                  }
                ),
              };
            })
          )
          .toEqual({
            labelFits: true,
            artworkFits: true,
            frameFillsArtwork: true,
            namesFit: true,
          });

      await expectNamesToFit();
      await page.addStyleTag({
        content: `
        .react-flow .family-tree-node-label[data-on-card] { font-size: 9px; }
        .react-flow .family-tree-node-label[data-on-card] [lang="ar"] { font-size: 22px; }
      `,
      });
      await expectNamesToFit();
      expect(
        await label.getByText('Yahya', { exact: true }).evaluate((name) => {
          const range = document.createRange();
          range.selectNodeContents(name);
          return range.getClientRects().length;
        })
      ).toBe(1);
      await reviewScreenshot(
        page,
        `family-tree-card-enlarged-text-${mode}.png`
      );
    });

    test('Family Tree retries a failed load within the page', async ({
      page,
    }) => {
      await mockAccount(page, {});
      let requests = 0;
      const retryResponse = Promise.withResolvers<void>();
      await page.route(
        (url) => url.pathname === '/family-tree',
        async (route) => {
          if (++requests === 1) {
            await route.fulfill({
              status: 503,
              json: { message: 'Unavailable' },
            });
            return;
          }
          await retryResponse.promise;
          await route.fulfill({
            json: [
              {
                _id: 'adam',
                uuid: 'adam',
                islamicName: 'Adam',
                arabicName: 'آدم',
                parents: [],
                lineages: [],
              },
            ],
          });
        }
      );

      await page.goto('/features/family-tree');
      const content = page.getByRole('region', { name: 'Features content' });
      const retry = content.getByRole('button', { name: 'Retry loading page' });
      await expect(retry).toBeInViewport();
      await retry.click();
      try {
        const loader = content.getByRole('status', {
          name: 'Loading Family Tree',
        });
        await expect(loader.locator('[data-loading-ring]')).toBeInViewport();
        const area = (await content.boundingBox())!;
        const ring = (await loader
          .locator('[data-loading-ring]')
          .boundingBox())!;
        expect(ring.x + ring.width / 2).toBeCloseTo(area.x + area.width / 2, 0);
        expect(ring.y + ring.height / 2).toBeCloseTo(
          area.y + area.height / 2,
          0
        );
      } finally {
        retryResponse.resolve();
      }
      await expect(
        page.getByRole('textbox', { name: 'Search Family Tree' })
      ).toBeVisible();
      await expect(content.getByText('Adam', { exact: true })).toBeInViewport();
      expect(requests).toBe(2);
    });

    test('Family Tree explains an empty result', async ({ page }) => {
      await mockAccount(page, { '/family-tree': [] });
      await page.goto('/features/family-tree');
      const content = page.getByRole('region', { name: 'Features content' });
      await expect(content.getByRole('status')).toHaveText(
        'No family tree members to display.'
      );
      await expect(content.locator('.react-flow')).toHaveCount(0);
    });

    test('Family Tree searches Arabic and Latin-script names and centers the selected node', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/family-tree': [
          { uuid: 'adam', name: 'Adam', arabic: 'آدم' },
          { uuid: 'ali', name: 'Ali', arabic: 'علي' },
          { uuid: 'uthman', name: 'Uthman', arabic: 'عثمان' },
        ].map(({ uuid, name, arabic }) => ({
          _id: uuid,
          uuid,
          islamicName: name,
          biblicalName: name,
          arabicName: arabic,
          parents: [],
          lineages: [],
        })),
      });
      await page.goto('/features/family-tree');
      const tree = page.locator('.react-flow');
      const search = page.getByRole('textbox', { name: 'Search Family Tree' });
      await expect(search).toBeVisible();
      const [canvas, field] = await Promise.all([
        tree.locator('.react-flow__renderer').boundingBox(),
        search.boundingBox(),
      ]);
      const rightInset = canvas!.x + canvas!.width - field!.x - field!.width;
      expect(rightInset).toBeCloseTo(field!.x - canvas!.x, 0);
      expect(field!.y - canvas!.y).toBeCloseTo(15, 0);
      const arabicName = tree.locator('[data-id="ali"] [lang="ar"]');
      await expect(arabicName).toHaveCSS('font-family', /ArabicFont/);
      await expect(arabicName).toHaveCSS('font-size', '13px');

      async function expectCentered(id: string) {
        const node = tree.locator(`[data-id="${id}"]`);
        await expect
          .poll(async () => {
            const target = (await node.boundingBox())!;
            return Math.max(
              Math.abs(
                target.x + target.width / 2 - canvas!.x - canvas!.width / 2
              ),
              Math.abs(
                target.y + target.height / 2 - canvas!.y - canvas!.height / 2
              )
            );
          })
          .toBeLessThan(2);
        await expect(tree.locator('.react-flow__viewport')).toHaveCSS(
          'transform',
          /^matrix\(1\.6/
        );
      }

      const results = page.getByRole('region', {
        name: 'Family Tree search results',
      });
      await search.fill('Uthman');
      const uthman = results.getByRole('button', { name: /Uthman/ });
      await expect(uthman.getByText('عثمان')).toHaveCSS(
        'font-family',
        /ArabicFont/
      );
      await expect(uthman.getByText('Uthman')).toHaveCSS('font-size', '14px');
      await expect(uthman.getByText('عثمان')).toHaveCSS('font-size', '24.5px');
      await reviewScreenshot(page, `family-tree-search-${mode}.png`);
      await uthman.click();
      await expect(results).toBeHidden();
      await expectCentered('uthman');

      await search.fill('عَلِيّ');
      await expect(results.getByRole('button', { name: /Ali/ })).toBeVisible();
      await search.press('Enter');
      await expectCentered('ali');

      await search.fill('unmatched name');
      await expect(results.getByRole('status')).toHaveText('No results.');
      await search.press('Escape');
      await expect(results).toBeHidden();
    });

    test('Family Tree shows bright vector calligraphy on all four caliph nodes', async ({
      page,
    }, info) => {
      const caliphs = [
        { uuid: 'abubakr', name: 'Abu Bakr', arabic: 'أبو بكر' },
        { uuid: 'umar', name: 'Umar', arabic: 'عمر' },
        { uuid: 'uthman', name: 'Uthman', arabic: 'عثمان' },
        { uuid: 'ali', name: 'Ali', arabic: 'علي' },
      ];
      await mockAccount(page, {
        '/family-tree': caliphs.map(({ uuid, name, arabic }) => ({
          _id: uuid,
          uuid,
          islamicName: name,
          biblicalName: name,
          arabicName: arabic,
          parents: [],
          lineages: [],
        })),
      });
      await page.goto('/features/family-tree');
      const nodes = page.locator('.react-flow__node-caliph');
      await expect(nodes).toHaveCount(caliphs.length);
      for (const { uuid, name } of caliphs) {
        const node = nodes.filter({ hasText: name });
        const calligraphy = node.locator(`[data-caliph-calligraphy="${uuid}"]`);
        await expect(calligraphy).toBeVisible();
        await expect(calligraphy).toHaveCSS(
          'mask-image',
          new RegExp(`/svgs/${uuid}\\.svg`)
        );
        await expect(calligraphy).toHaveCSS(
          'background-image',
          /linear-gradient\([^)]*rgb\(254, 252, 191\), rgb\(\d+, \d+, \d+\)\)/
        );
        await expect(calligraphy.locator('..')).toHaveCSS(
          'background-image',
          /linear-gradient/
        );
      }
      const path = info.outputPath(`family-tree-caliph-medallions-${mode}.png`);
      await page
        .locator('.react-flow')
        .screenshot({ path, animations: 'disabled' });
      await info.attach('Family Tree caliph medallions', {
        path,
        contentType: 'image/png',
      });
    });

    test('Family Tree opening zoom centers Muhammad', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'adam',
            uuid: 'adam',
            islamicName: 'Adam',
            parents: [],
            lineages: [],
          },
          {
            _id: 'muhammad',
            uuid: 'muhammad',
            islamicName: 'Muhammad',
            parents: [],
            lineages: [],
          },
        ],
      });

      const frames: { time: number; zoom: number }[] = [];
      await page.exposeFunction(
        'recordTreeZoom',
        (time: number, zoom: number) => {
          if (frames.at(-1)?.zoom !== zoom) frames.push({ time, zoom });
        }
      );
      await page.addInitScript(() => {
        const instrumentedWindow = window as Window & {
          recordTreeZoom: (time: number, zoom: number) => void;
        };
        const observer = new MutationObserver(() => {
          const viewport = document.querySelector('.react-flow__viewport');
          if (!viewport) return;
          const transform = new DOMMatrix(getComputedStyle(viewport).transform);
          instrumentedWindow.recordTreeZoom(performance.now(), transform.a);
        });
        observer.observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['style'],
        });
      });

      await page.goto('/features/family-tree', {
        waitUntil: 'domcontentloaded',
      });
      await expect.poll(() => frames.at(-1)?.zoom).toBe(1.2);

      const overviewIndex = frames.findIndex(({ zoom }) => zoom < 0.9);
      expect(overviewIndex).toBeGreaterThanOrEqual(0);
      const transition = frames.slice(overviewIndex + 1);
      expect(transition.length).toBeGreaterThan(0);
      expect(transition.map(({ zoom }) => zoom)).toEqual(
        transition.map(({ zoom }) => zoom).sort((a, b) => a - b)
      );

      const tree = page.locator('.react-flow');
      const canvas = await tree.locator('.react-flow__renderer').boundingBox();
      const prophet = await tree.locator('[data-id="muhammad"]').boundingBox();
      expect(canvas).not.toBeNull();
      expect(prophet).not.toBeNull();
      expect(
        Math.abs(
          prophet!.x + prophet!.width / 2 - canvas!.x - canvas!.width / 2
        )
      ).toBeLessThan(2);
      expect(
        Math.abs(
          prophet!.y + prophet!.height / 2 - canvas!.y - canvas!.height / 2
        )
      ).toBeLessThan(2);
    });

    test('Android Prayers and settings sheet', async ({ page }) => {
      await page.addInitScript(() => {
        const state = {
          settings: {
            location: {
              label: 'Delhi',
              latitude: 28.61,
              longitude: 77.21,
              zone: 'Asia/Kolkata',
            },
            method: 'NORTH_AMERICA',
            hanafi: false,
            reminderModes: {},
            azanSound: 'adhan',
            fajrAzanSound: 'adhan-fajr',
            phoneSound: 'system-alarm',
          },
          sounds: [{ id: 'adhan', label: 'Azan', group: 'azan' }],
          times: { FAJR: Date.parse('2026-12-08T00:30:00Z') },
          nextPrayer: null,
          notificationsAllowed: false,
          exactAlarmsAllowed: false,
          scheduleAvailable: false,
        };
        Object.assign(window, {
          CapacitorCustomPlatform: { name: 'android' },
          Capacitor: {
            PluginHeaders: [
              {
                name: 'MuminbookPrayers',
                methods: [
                  'getState',
                  'importSound',
                  'stopPreview',
                  'removeListener',
                ].map((name) => ({
                  name,
                  rtype: 'promise',
                })),
              },
            ],
            nativePromise: async (_plugin: string, method: string) => {
              if (method === 'getState') return state;
              if (method === 'importSound') {
                return {
                  state: {
                    ...state,
                    settings: { ...state.settings, azanSound: 'imported-azan' },
                    sounds: [
                      ...state.sounds,
                      {
                        id: 'imported-azan',
                        label: 'Imported Azan',
                        group: 'imported',
                      },
                    ],
                  },
                };
              }
            },
            nativeCallback: async () => 'fixture-listener',
          },
        });
      });
      await page.goto('/prayers');
      const settings = page.getByRole('button', { name: 'Prayer settings' });
      await expect(settings).toBeVisible();
      await screenshot(page, `prayers-${mode}.png`);
      await settings.click();
      await expect(
        page.getByRole('combobox', { name: 'Location' })
      ).toBeVisible();
      await screenshot(page, `prayer-settings-${mode}.png`);
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Import sound' }).click();
      const removeSound = page
        .getByRole('group', { name: 'Azan for other prayers' })
        .getByRole('button', { name: 'Remove Imported Azan' });
      await expect(removeSound.locator('svg')).toHaveAttribute(
        'viewBox',
        '0 0 64 64'
      );
      await page.mouse.move(0, 0);
      await expect(removeSound).toHaveScreenshot(
        `prayer-remove-sound-${mode}.png`
      );
    });
  });
}

for (const mode of ['light', 'dark'] as const) {
  test(
    'Ibn Kathir range reading in ' + mode + ' mode',
    async ({ page }, testInfo) => {
      await page.addInitScript(
        (colorMode) => localStorage.setItem('chakra-ui-color-mode', colorMode),
        mode
      );
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/windows': [
          {
            _id: 'kathir-window',
            type: 'Suhuf',
            typeId: { _id: 'kathir', title: 'Tafsir study' },
          },
        ],
        '/suhuf/kathir': {
          _id: 'kathir',
          title: 'Tafsir study',
          config: {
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
                active: true,
                direction: 'left',
                fileType: 'reading',
                source: 'ibn-kathir',
              },
            ],
          },
        },
        '/books': [{ uuid: 'ibn-kathir', label: 'Ibn Kathir - Abridged' }],
        '/books/quran-structure': {},
        '/books/surahs': [
          {
            _id: 'opening',
            uuid: 1,
            totalAyat: 7,
            name: 'Al-Fatihah',
            transliteration: 'Al-Fatihah',
          },
        ],
        '/books/juz': [],
      });
      await page.route('http://localhost:4005/books/ibn-kathir?*', (route) =>
        route.fulfill({
          json: {
            data: [
              {
                _id: '1',
                uuid: 1,
                surahId: 'opening',
                ayahNumber: 1,
                surahStart: true,
                content: {
                  text: '<h2>Sample commentary</h2><p>Commentary for a group of ayat.</p><p>The next paragraph remains available in the same reader.</p>',
                  tafsir: {
                    passageId: 1691,
                    endUuid: 7,
                    from: '1:1',
                    to: '1:7',
                  },
                },
              },
            ],
            anchorUuid: 1,
            prevCursor: 1,
            nextCursor: 7,
            hasNext: false,
            hasPrevious: false,
          },
        })
      );
      await page.goto('/dashboard');
      await page
        .getByRole('button', { name: 'Tafsir study', exact: true })
        .click();
      const reader = page.getByRole('region', { name: 'Book text' });
      await expect(reader).toBeVisible();
      await expect(reader).toContainText(
        /Commentary\s*for\s*a\s*group\s*of\s*ayat\./
      );
      await expect(
        reader
          .locator('[data-reading-text]')
          .filter({ hasText: /^Commentary/ })
          .first()
      ).toBeVisible();
      await expect(reader.getByRole('heading').first()).toContainText('1:1');
      await reader.screenshot({
        path: testInfo.outputPath('tafsir-' + mode + '.png'),
      });
    }
  );
}

for (const mode of ['light', 'dark'] as const) {
  test(
    'Library cards stay aligned with long descriptions in ' + mode,
    async ({ page }, testInfo) => {
      await page.addInitScript(
        (value) => localStorage.setItem('chakra-ui-color-mode', value),
        mode
      );
      await mockAccount(page, {
        '/books': [
          {
            _id: 'translation',
            uuid: 'sahih',
            label: 'Saheeh International',
            author: 'Saheeh International',
            image: 'sahih-int-cover.jpg',
            description: 'A short description.',
            coverColor: '#112642',
          },
          {
            _id: 'tafsir',
            uuid: 'ibn-kathir',
            label: 'Ibn Kathir - Abridged',
            author: 'Hafiz Ibn Kathir',
            image: 'ibn-kathir-cover.png',
            description: 'A longer description for the commentary. '.repeat(60),
            coverColor: '#413149',
          },
        ],
      });
      await page.goto('/library/books');
      const cards = page.getByTestId('explorer-reading-book');
      await expect(cards).toHaveCount(2);
      const first = await cards.nth(0).boundingBox();
      const second = await cards.nth(1).boundingBox();
      expect(first?.height).toBe(second?.height);
      expect(first?.width).toBe(second?.width);
      const coverSizes = await cards
        .locator('.book-frame')
        .evaluateAll((nodes) =>
          nodes.map((node) => ({
            width: node.getBoundingClientRect().width,
            height: node.getBoundingClientRect().height,
          }))
        );
      expect(coverSizes[0]).toEqual(coverSizes[1]);
      await expect(
        cards.nth(1).getByText('Ibn Kathir - Abridged', { exact: true })
      ).toHaveCSS('white-space', 'nowrap');
      const description = cards
        .nth(1)
        .getByRole('region', { name: 'Ibn Kathir - Abridged description' });
      expect(
        await description.evaluate(
          (node) => node.scrollHeight > node.clientHeight
        )
      ).toBe(true);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await cards.nth(0).hover();
      await expect(cards.nth(0).locator('.hardcover_front')).toHaveCSS(
        'transition-duration',
        '0s'
      );
      await page.screenshot({
        path: testInfo.outputPath('library-cards-' + mode + '.png'),
      });
    }
  );
}
