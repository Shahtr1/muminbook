import type { Page } from '@playwright/test';
import type { NativeDocument } from '../../../packages/platform/core/src/nativeDocument';
import type { Suhuf, SuhufConfig } from '../../../packages/suhuf/src/types';

const fileId = '111111111111111111111111';
export async function mockWorkspaceOwnership(page: Page) {
  const workspaces = new Map<string, Suhuf>();
  let next = 0;
  let offline = false;
  let content: NativeDocument = {
    schemaVersion: 1,
    revision: 0,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { id: '86e833c9-2435-473f-b4b9-6922c56ba12f' },
        },
      ],
    },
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
    if (path === '/suhuf/annotations')
      return route.fulfill({ json: { items: [], nextCursor: null } });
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
