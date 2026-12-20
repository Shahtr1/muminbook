import type { NativeDocument } from '../../packages/platform/core/src/nativeDocument';
import { expect, test, type Page } from '@playwright/test';
import type { Suhuf, SuhufConfig } from '../../packages/suhuf/src/types';

const fileId = '111111111111111111111111';
async function fixture(page: Page) {
  const workspaces = new Map<string, Suhuf>();
  let next = 0;
  let offline = false;
  let content: NativeDocument = {
    schemaVersion: 1,
    revision: 0,
    content: { type: 'doc', content: [{ type: 'paragraph' }] },
  };
  const requests: { kind: string; source: string }[] = [];
  const resource = {
    _id: fileId,
    type: 'file',
    name: 'Study notes',
    path: 'my-files/Study notes',
    fileFormat: 'document',
  };
  const add = (id: string, kind = 'file', source = fileId): Suhuf => {
    const fileType = kind === 'file' ? 'user' : 'reading';
    const tabId = `${kind === 'file' ? 'file' : 'book'}:${source}`;
    const workspace: Suhuf = {
      _id: id,
      title: `Study ${id}`,
      tabsRevision: 0,
      config: {
        panels: [
          {
            direction: 'left',
            active: true,
            fileType,
            source,
            activeTabId: tabId,
            tabs: [
              {
                id: tabId,
                source,
                fileType,
                name: kind === 'file' ? resource.name : 'Saheeh International',
              },
            ],
          },
          {
            direction: 'right',
            active: false,
            fileType: 'none',
            tabs: [],
            activeTabId: null,
          },
        ],
      },
    };
    workspaces.set(id, workspace);
    return workspace;
  };
  await page.route('http://localhost:4005/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/auth/csrf')
      return route.fulfill({ json: { csrfToken: 'test-token' } });
    if (path === '/user')
      return route.fulfill({
        json: { _id: 'reader', name: 'Reader', roles: ['user'] },
      });
    if (path === '/windows')
      return route.fulfill({
        json: [...workspaces.values()].map(({ _id, title }) => ({
          _id: `window-${_id}`,
          type: 'Suhuf',
          typeId: { _id, title },
        })),
      });
    if (path === '/windows/sada')
      return route.fulfill({
        json: {
          open: false,
          view: 'browse',
          category: 'Surahs',
          reciter: '',
          search: '',
        },
      });
    if (path.startsWith('/suhuf/books/') && path.endsWith('/workspaces')) {
      const source = path.split('/')[3];
      return route.fulfill({
        json: [...workspaces.values()]
          .filter(({ config }) =>
            config?.panels?.some(({ tabs }) =>
              tabs?.some(
                (tab) => tab.fileType === 'reading' && tab.source === source
              )
            )
          )
          .map(({ _id, title }) => ({ id: _id, title })),
      });
    }
    if (path === '/suhuf/open') {
      const input = route.request().postDataJSON() as {
        kind: string;
        source: string;
      };
      requests.push(input);
      const existing =
        input.kind === 'file' &&
        [...workspaces.values()].find(({ config }) =>
          config?.panels?.some(({ tabs }) =>
            tabs?.some(
              (tab) => tab.fileType === 'user' && tab.source === input.source
            )
          )
        );
      const workspace =
        existing || add(`opened-${++next}`, input.kind, input.source);
      return route.fulfill({
        json: { suhufId: workspace._id, existing: Boolean(existing) },
      });
    }
    if (path === '/books')
      return route.fulfill({
        json: [
          {
            _id: 'sahih',
            uuid: 'sahih',
            label: 'Saheeh International',
            author: 'Saheeh International',
            description: 'An English translation of the meanings of the Quran.',
            createdAt: '2026-01-01',
            coverColor: '#112642',
            image: '',
          },
        ],
      });
    if (path === '/books/sahih')
      return route.fulfill({ json: { data: [], hasNext: false } });
    if (
      path === '/books/surahs' ||
      path === '/books/juz' ||
      path === '/books/quran-recitations'
    )
      return route.fulfill({ json: [] });
    if (
      path === '/books/quran-structure' ||
      path === '/suhuf/quran-reading-preferences'
    )
      return route.fulfill({ json: {} });
    if (path === '/resources') return route.fulfill({ json: [resource] });
    if (path === '/resources/overview')
      return route.fulfill({ json: { pinned: [], quickAccess: [] } });
    if (
      path === '/resources/is-my-files-empty' ||
      path === '/resources/is-trash-empty'
    )
      return route.fulfill({ json: false });
    if (path === `/resources/${fileId}`)
      return route.fulfill({ json: resource });
    if (path === `/resources/${fileId}/content`) {
      if (route.request().method() === 'PATCH') {
        if (offline)
          return route.fulfill({ status: 503, json: { message: 'Offline' } });
        const draft = route.request().postDataJSON() as NativeDocument;
        if (draft.revision !== content.revision)
          return route.fulfill({
            status: 409,
            json: { message: 'A newer version has been saved.' },
          });
        content = { ...draft, revision: content.revision + 1 };
      }
      return route.fulfill({ json: content });
    }
    if (path.startsWith('/suhuf/files/') && path.endsWith('/workspace'))
      return route.fulfill({ json: null });
    if (path.startsWith('/suhuf/')) {
      const [, , id, action] = path.split('/');
      const workspace = workspaces.get(id);
      if (!workspace)
        return route.fulfill({
          status: 404,
          json: { message: 'Suhuf not found' },
        });
      if (action === 'config') {
        const patch = route.request().postDataJSON() as SuhufConfig;
        workspace.config = {
          ...workspace.config,
          ...patch,
          layout: { ...workspace.config?.layout, ...patch.layout },
        };
        if (patch.panels)
          workspace.tabsRevision = (workspace.tabsRevision ?? 0) + 1;
      }
      return route.fulfill({ json: workspace });
    }
    return route.fallback();
  });
  return {
    workspaces,
    add,
    requests,
    setSavedDocument: (saved: NativeDocument) => {
      content = saved;
    },
    savedRevision: () => content.revision,
    setOffline: (value: boolean) => {
      offline = value;
    },
  };
}

for (const mode of ['light', 'dark']) {
  test(`${mode}: Library books offer existing or new Suhuf windows and files reuse their owner`, async ({
    page,
  }) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    const state = await fixture(page);
    await page.goto('/library/books');
    const book = () =>
      page.getByRole('button', {
        name: 'Open Saheeh International',
      });
    await book().click();
    await expect(page).toHaveURL('/suhuf/opened-1');
    await page
      .getByRole('banner')
      .getByRole('button', { name: 'Minimize window' })
      .click();
    await book().click();
    const dialog = page.getByRole('dialog', {
      name: 'Open Saheeh International',
    });
    await expect(
      dialog.getByRole('button', { name: 'Go to Study opened-1' })
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    expect(state.workspaces.size).toBe(1);
    await expect(book()).toBeFocused();
    await expect(book()).toHaveCSS('outline-width', '0px');
    await book().focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(book()).toBeFocused();
    await expect(book()).toHaveCSS('outline-width', '2px');
    await book().click();
    await dialog.getByRole('button', { name: 'Go to Study opened-1' }).click();
    await expect(page).toHaveURL('/suhuf/opened-1');
    expect(state.requests).toHaveLength(1);
    await page
      .getByRole('banner')
      .getByRole('button', { name: 'Minimize window' })
      .click();
    await book().click();
    await dialog.getByRole('button', { name: 'Open in a new Suhuf' }).click();
    await expect(page).toHaveURL('/suhuf/opened-2');
    await page
      .getByRole('banner')
      .getByRole('button', { name: 'Minimize window' })
      .click();
    await page
      .getByRole('navigation', { name: 'Library views' })
      .getByRole('link', { name: 'My Files' })
      .click();
    const file = () =>
      page
        .getByTestId('file-item')
        .getByRole('button', { name: /^Study notes/ });
    await file().click();
    await expect(page).toHaveURL('/suhuf/opened-3');
    await expect(
      page.getByRole('textbox', { name: 'Document text' })
    ).toBeVisible();
    await page
      .getByRole('banner')
      .getByRole('button', { name: 'Minimize window' })
      .click();
    await file().click();
    await expect(page).toHaveURL('/suhuf/opened-3');
    expect(state.workspaces.size).toBe(3);
    expect(state.requests.map(({ kind }) => kind)).toEqual([
      'book',
      'book',
      'file',
      'file',
    ]);
    await page
      .getByRole('banner')
      .getByRole('button', { name: 'Minimize window' })
      .click();
    if (test.info().project.name === 'mobile')
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await page
      .getByRole('navigation', { name: 'Explorer navigation' })
      .getByRole('region', { name: 'Folder tree' })
      .getByRole('button', { name: 'Study notes', exact: true })
      .click();
    await expect(page).toHaveURL('/suhuf/opened-3');
    expect(state.workspaces.size).toBe(3);

    await test.info().attach(`file-owner-${mode}`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });

  test(`${mode}: remote workspace deletion preserves an offline draft when its file is reopened`, async ({
    page,
  }) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.clock.install();
    const state = await fixture(page);
    state.add('original');
    await page.goto('/library/my-files');
    const file = () =>
      page
        .getByTestId('file-item')
        .getByRole('button', { name: /^Study notes/ });
    await file().click();
    await expect(page).toHaveURL('/suhuf/original');
    const editor = page.getByRole('textbox', { name: 'Document text' });
    await editor.fill('Unsaved mobile notes');
    state.setOffline(true);
    state.workspaces.delete('original');
    await page.clock.fastForward(15_001);
    await expect(page).toHaveURL('/library/my-files');
    await expect(page.getByText(/was closed on another device/)).toBeVisible();
    await file().click();
    await expect(page).toHaveURL('/suhuf/opened-1');
    await expect(editor).toContainText('Unsaved mobile notes');
    await expect(
      page.getByRole('button', { name: 'Retry save' })
    ).toBeVisible();
    state.setOffline(false);
    await page.getByRole('button', { name: 'Retry save' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: /^Saved$/ })
    ).toBeVisible();
    expect(state.workspaces.has('original')).toBe(false);
    expect(state.workspaces.size).toBe(1);
    await test.info().attach(`recovered-draft-${mode}`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });
  test(`${mode}: cancelling a pending book lookup never creates a workspace`, async ({
    page,
  }) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    const state = await fixture(page);
    const release = Promise.withResolvers<void>();
    let delivered = false;
    await page.route(
      'http://localhost:4005/suhuf/books/sahih/workspaces',
      async (route) => {
        await release.promise;
        await route.fulfill({ json: [] }).catch(() => {});
        delivered = true;
      }
    );
    await page.goto('/library/books');
    await page
      .getByRole('button', { name: 'Open Saheeh International' })
      .click();
    const dialog = page.getByRole('dialog', {
      name: 'Open Saheeh International',
    });
    await expect(dialog.getByRole('status')).toHaveText('Finding open Suhuf…');
    const area = (await dialog
      .getByTestId('workspace-chooser-state')
      .boundingBox())!;
    const ring = (await dialog.locator('[data-loading-ring]').boundingBox())!;
    expect(
      Math.abs(area.x + area.width / 2 - ring.x - ring.width / 2)
    ).toBeLessThan(1);
    expect(
      Math.abs(area.y + area.height / 2 - ring.y - ring.height / 2)
    ).toBeLessThan(1);
    await test.info().attach(`chooser-pending-${mode}`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    release.resolve();
    await expect.poll(() => delivered).toBe(true);
    await expect(dialog).toBeHidden();
    expect(state.workspaces.size).toBe(0);
    expect(state.requests).toHaveLength(0);
  });

  test(`${mode}: closing a listed workspace elsewhere does not create a replacement without asking`, async ({
    page,
  }) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    const state = await fixture(page);
    state.add('old-study', 'book', 'sahih');
    await page.goto('/library/books');
    await page
      .getByRole('button', { name: 'Open Saheeh International' })
      .click();
    const dialog = page.getByRole('dialog', {
      name: 'Open Saheeh International',
    });
    await expect(
      dialog.getByRole('button', { name: 'Go to Study old-study' })
    ).toBeVisible();
    state.workspaces.delete('old-study');
    await dialog.getByRole('button', { name: 'Go to Study old-study' }).click();
    await expect(
      dialog.getByText('This book is no longer open in a Suhuf.')
    ).toBeVisible();
    expect(state.workspaces.size).toBe(0);
    expect(state.requests).toHaveLength(0);
    await dialog.getByRole('button', { name: 'Open in a new Suhuf' }).click();
    await expect(page).toHaveURL('/suhuf/opened-1');
    expect(state.workspaces.size).toBe(1);
  });
  test(`${mode}: saved-version review keeps formatted text readable and can accept it without saving over the other device`, async ({
    page,
  }) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    const state = await fixture(page);
    state.add('review-study');
    await page.goto('/library/my-files');
    await page
      .getByTestId('file-item')
      .getByRole('button', { name: /^Study notes/ })
      .click();
    const editor = page.getByRole('textbox', { name: 'Document text' });
    await editor.fill('My local draft');
    state.setSavedDocument({
      schemaVersion: 1,
      revision: 1,
      content: {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 2, id: 'e059a51f-a91a-4c48-a792-b7521aa33101' },
            content: [{ type: 'text', text: 'Saved reading notes' }],
          },
          {
            type: 'paragraph',
            attrs: { id: 'e059a51f-a91a-4c48-a792-b7521aa33102' },
            content: [
              {
                type: 'text',
                text: 'Saved emphasis',
                marks: [
                  { type: 'bold' },
                  {
                    type: 'textStyle',
                    attrs: { fontSize: 24, fontFamily: 'Georgia' },
                  },
                ],
              },
            ],
          },
          {
            type: 'paragraph',
            attrs: { dir: 'rtl', id: 'e059a51f-a91a-4c48-a792-b7521aa33103' },
            content: [{ type: 'text', text: 'ملاحظات الدراسة' }],
          },
          ...Array.from({ length: 30 }, (_, i) => ({
            type: 'paragraph',
            attrs: {
              id: `e059a51f-a91a-4c48-a792-b7521aa332${String(i).padStart(2, '0')}`,
            },
            content: [
              {
                type: 'text',
                text: `Saved note ${i + 1}: ${'reading '.repeat(12)}`,
              },
            ],
          })),
        ],
      },
    });
    await expect(
      page.getByText('A newer version has been saved.', { exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Review saved version' }).click();
    const review = page.getByRole('region', {
      name: 'Saved version',
      exact: true,
    });
    const body = review.getByRole('region', { name: 'Saved version text' });
    const readonly = review.getByRole('document', {
      name: 'Saved document text',
    });
    await expect(readonly).toHaveAttribute('contenteditable', 'false');
    await expect(
      review.locator('header').getByRole('heading', { name: 'Saved version' })
    ).toBeInViewport();
    await expect(
      readonly.getByRole('heading', { name: 'Saved reading notes' })
    ).toBeVisible();
    await expect(readonly.locator('strong')).toHaveText('Saved emphasis');
    await expect(readonly.locator('span[style*="font-size"]')).toHaveCSS(
      'font-size',
      '24px'
    );
    await expect(readonly.locator('p[dir="rtl"]')).toHaveText(
      'ملاحظات الدراسة'
    );
    await expect(editor).toContainText('My local draft');
    const dimensions = await body.evaluate((element) => ({
      height: element.clientHeight,
      scroll: element.scrollHeight,
      width: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(dimensions.height).toBeGreaterThan(40);
    expect(dimensions.scroll).toBeGreaterThan(dimensions.height);
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
    await body.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect(review.locator('header')).toBeInViewport();
    await expect(
      review.getByRole('button', { name: 'Use saved version' })
    ).toBeInViewport();
    await expect(
      review.getByRole('button', { name: 'Keep my draft' })
    ).toBeInViewport();
    await body.evaluate((element) => {
      element.scrollTop = 0;
    });
    await test.info().attach(`saved-review-${mode}`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await review.getByRole('button', { name: 'Use saved version' }).click();
    await expect(review).toBeHidden();
    await expect(editor).toContainText('Saved reading notes');
    await expect(editor).not.toContainText('My local draft');
    expect(state.savedRevision()).toBe(1);
  });
}
