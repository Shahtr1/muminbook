import assert from 'node:assert/strict';
import type { Page } from '@playwright/test';
import { documentCitations, type NativeDocument } from '@muminbook/core';
import { quranAyat } from '../../packages/backend/src/features/books/__tests__/fixtures/quran-ayat';
import { surahsApi } from '../../packages/backend/src/features/books/seed/surahsApi';
import type { SuhufConfig } from '../../packages/suhuf/src/types';
import { positionKey } from '../../packages/suhuf/src/workspace/workspacePositionKey';
import { mockSuhuf } from './suhuf-fixture';
import {
  studyAnnotations,
  studyCitation,
  studyDocument,
  studyEdition as edition,
  studyFileFolders,
  studyHistoryEntries,
  studyPassageText,
  studySource as source,
} from './suhuf-study-data';

export const studyWorkspace = 'perf-study';
export const studyFile = 'a'.repeat(24);
export const studyBookSize = quranAyat.length;
export const studyDelayMs = 150;

export async function mockStudy(
  page: Page,
  appOrigin: string,
  tabCount?: number
) {
  await mockSuhuf(page, appOrigin);
  let savedDocument = studyDocument();
  const config: SuhufConfig = {
    layout: { isSplit: true, isBottomTabOpen: false },
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'reading',
        source,
        activeTabId: `book:${source}`,
        tabs: [{ id: `book:${source}`, fileType: 'reading', source }],
      },
      {
        direction: 'right',
        active: false,
        fileType: 'user',
        source: studyFile,
        activeTabId: `file:${studyFile}`,
        tabs: [
          {
            id: `file:${studyFile}`,
            fileType: 'user',
            source: studyFile,
            name: 'Benchmark notes',
          },
        ],
      },
    ],
    connectionHistory: {
      cursor: studyHistoryEntries - 1,
      entries: Array.from({ length: studyHistoryEntries }, (_, index) => ({
        source: { kind: 'book', source, name: 'Study translation' },
        position: { id: `ayah-${index + 1}`, uuid: index + 1, offset: 0 },
        visitedAt: '2026-01-01T00:00:00.000Z',
      })),
    },
  };
  const workspace = {
    _id: studyWorkspace,
    title: 'Suhuf study benchmark',
    config,
    tabsRevision: 0,
  };
  const files = [
    {
      _id: studyFile,
      name: 'Benchmark notes',
      type: 'file',
      fileFormat: 'document',
      path: 'my-files/Benchmark notes',
    },
    ...Array.from({ length: studyFileFolders }, (_, index) => ({
      _id: (1000 + index).toString(16).padStart(24, '0'),
      name: `Study folder ${index}`,
      type: 'folder',
      path: `my-files/Study folder ${index}`,
    })),
  ];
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
      uuid: source,
      label: 'Study translation',
      order: 2,
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'translations',
        resourceId: 20,
      },
    },
    {
      uuid: 'ibn-kathir',
      label: 'Study commentary',
      order: 3,
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'tafsirs',
        resourceId: 169,
      },
    },
  ];
  const scaleFiles = Array.from({ length: tabCount ?? 0 }, (_, index) => ({
    _id: (2000 + index).toString(16).padStart(24, '0'),
    name: `Study Document ${String(index + 1).padStart(2, '0')}`,
    type: 'file' as const,
    fileFormat: 'document' as const,
    path: `my-files/Study Document ${String(index + 1).padStart(2, '0')}`,
  }));
  if (tabCount) {
    const right = config.panels![1];
    const openFiles = scaleFiles.slice(0, tabCount - 3);
    right.tabs!.push(
      ...openFiles.map((file) => ({
        id: `file:${file._id}`,
        source: file._id,
        name: file.name,
        fileType: 'user' as const,
      }))
    );
    const connectionTabs = [
      ...books.map((book) => ({
        kind: 'book' as const,
        source: book.uuid,
        name: book.label,
      })),
      ...scaleFiles.slice(0, tabCount - books.length).map((file) => ({
        kind: 'file' as const,
        source: file._id,
        name: file.name,
      })),
    ];
    config.layout = {
      ...config.layout,
      connectionTabs,
      bottomTab: `book:${source}`,
      isBottomTabOpen: true,
    };
    config.positions = Object.fromEntries(
      books.map((book) => [
        positionKey(['connections', 'book', book.uuid]),
        { id: 'ayah-30', uuid: 30, offset: 0 },
      ])
    );
    files.push(...scaleFiles);
  }
  const annotations = Array.from({ length: studyAnnotations }, (_, index) => ({
    _id: (index + 1).toString(16).padStart(24, '0'),
    source,
    edition,
    kind: 'ayah',
    passage: String(index + 1),
    uuid: index + 1,
    label: studyCitation(index + 1).label,
    selectedText: `Study fixture passage ${index + 1}.`,
    textOffset: 0,
    offset: 0,
    color: 'yellow',
    comment: `Benchmark comment ${String(index + 1).padStart(3, '0')}`,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    status: 'current',
  }));
  let nextAnnotation = studyAnnotations + 1;
  let annotationGate: Promise<void> | undefined;
  let annotationPages = 0;
  let bookPages = 0;
  await page.route('http://127.0.0.1:4179/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    const method = route.request().method();
    if (tabCount && pathname === '/user')
      return route.fulfill({
        json: {
          _id: 'reader',
          name: 'Reader',
          email: 'reader@example.test',
          roles: ['user'],
          productLimits: { maxSuhufFileTabs: tabCount },
        },
      });
    const scaleFile = scaleFiles.find(
      (file) =>
        pathname.startsWith(`/resources/${file._id}`) ||
        pathname === `/suhuf/files/${file._id}/workspace`
    );
    if (scaleFile) {
      if (pathname.endsWith('/workspace')) return route.fulfill({ json: null });
      if (pathname.endsWith('/backlinks')) return route.fulfill({ json: [] });
      if (pathname.endsWith('/content'))
        return route.fulfill({ json: studyDocument() });
      return route.fulfill({ json: scaleFile });
    }
    if (pathname === '/windows')
      return route.fulfill({
        json: [
          {
            _id: 'study-window',
            type: 'Suhuf',
            typeId: { _id: studyWorkspace, title: workspace.title },
          },
        ],
      });
    if (pathname === `/suhuf/${studyWorkspace}`)
      return route.fulfill({ json: workspace });
    if (pathname === `/suhuf/${studyWorkspace}/config`) {
      const patch = route.request().postDataJSON() as SuhufConfig;
      const { layout, positions, ...rest } = patch;
      Object.assign(config, rest, {
        layout: { ...config.layout, ...layout },
        positions: { ...config.positions, ...positions },
      });
      if (layout?.connectionTabs) workspace.tabsRevision++;
      return route.fulfill({ json: workspace });
    }
    if (pathname === '/books') return route.fulfill({ json: books });
    if (pathname === '/books/surahs')
      return route.fulfill({
        json: surahsApi.map((surah) => ({ ...surah, _id: String(surah.uuid) })),
      });
    if (
      pathname === '/resources/is-my-files-empty' ||
      pathname === '/resources/is-trash-empty'
    )
      return route.fulfill({ json: false });
    if (pathname === '/resources')
      return route.fulfill({
        json:
          !searchParams.has('path') || searchParams.get('path') === 'my-files'
            ? files
            : [],
      });
    if (pathname === '/resources/search')
      return route.fulfill({
        json: {
          matches: files
            .filter(({ name }) =>
              name
                .toLowerCase()
                .includes((searchParams.get('q') ?? '').toLowerCase())
            )
            .slice(0, 50),
          hasMore: false,
        },
      });
    if (pathname === `/suhuf/files/${studyFile}/workspace`)
      return route.fulfill({
        json: { suhufId: studyWorkspace, title: workspace.title },
      });
    if (pathname === `/resources/${studyFile}`)
      return route.fulfill({
        json: {
          path: 'my-files/Benchmark notes',
          type: 'file',
          fileFormat: 'document',
        },
      });
    if (pathname === `/resources/${studyFile}/backlinks`)
      return route.fulfill({ json: [] });
    if (pathname === `/resources/${studyFile}/content`) {
      if (method === 'PATCH') {
        const draft: NativeDocument = route.request().postDataJSON();
        assert.equal(draft.revision, savedDocument.revision);
        await new Promise((resolve) => setTimeout(resolve, studyDelayMs));
        savedDocument = { ...draft, revision: draft.revision + 1 };
      }
      return route.fulfill({ json: savedDocument });
    }
    if (pathname === '/suhuf/citations') {
      const uuid = Number(searchParams.get('uuid'));
      const requestedSource = searchParams.get('source') ?? source;
      const citation = studyCitation(uuid);
      citation.address.source = requestedSource;
      if (requestedSource === 'ibn-kathir')
        citation.address.kind = 'commentary';
      return route.fulfill({
        json: {
          citation,
          uuid,
          title: books.find((book) => book.uuid === requestedSource)?.label,
          quotationText: studyPassageText(uuid),
          files: documentCitations(savedDocument.content)
            .filter(
              ({ citation }) =>
                'passage' in citation.address &&
                citation.address.passage === String(uuid) &&
                citation.address.source === requestedSource &&
                citation.address.edition === edition
            )
            .map(({ blockId }) => ({
              blockId,
              id: studyFile,
              name: 'Benchmark notes',
            })),
        },
      });
    }
    if (pathname === '/suhuf/annotations' && method === 'GET') {
      annotationPages++;
      const cursor = searchParams.get('cursor');
      const items = annotations
        .filter(
          (item) =>
            (!searchParams.has('source') ||
              item.source === searchParams.get('source')) &&
            (!cursor || item._id < cursor)
        )
        .sort((a, b) => b._id.localeCompare(a._id));
      return route.fulfill({
        json: {
          items: items.slice(0, 100),
          nextCursor: items.length > 100 ? items[99]._id : null,
        },
      });
    }
    if (pathname === '/suhuf/annotations' && method === 'POST') {
      const input = route.request().postDataJSON();
      const item = {
        ...input,
        _id: (nextAnnotation++).toString(16).padStart(24, '0'),
        uuid: input.passage,
        passage: String(input.passage),
        edition,
        kind: 'ayah',
        label: studyCitation(input.passage).label,
        offset: input.textOffset,
        status: 'current',
      };
      await annotationGate;
      await new Promise((resolve) => setTimeout(resolve, studyDelayMs));
      annotations.push(item);
      return route.fulfill({ status: 201, json: item });
    }
    if (pathname.startsWith('/suhuf/annotations/') && method === 'PATCH') {
      const item = annotations.find(
        (annotation) => annotation._id === pathname.split('/').at(-1)
      );
      assert(item);
      await new Promise((resolve) => setTimeout(resolve, studyDelayMs));
      Object.assign(item, route.request().postDataJSON());
      return route.fulfill({ json: item });
    }
    if (pathname.startsWith('/suhuf/annotations/') && method === 'DELETE') {
      const index = annotations.findIndex(
        (annotation) => annotation._id === pathname.split('/').at(-1)
      );
      assert(index >= 0);
      await new Promise((resolve) => setTimeout(resolve, studyDelayMs));
      annotations.splice(index, 1);
      return route.fulfill({ json: { deleted: true } });
    }
    if (
      pathname === `/books/${source}` ||
      pathname === '/books/indopak' ||
      pathname === '/books/ibn-kathir'
    ) {
      bookPages++;
      const anchorUuid =
        Number(searchParams.get('atUuid')) ||
        quranAyat.find(
          (ayah) => ayah.surahId === Number(searchParams.get('divisionNumber'))
        )?.uuid ||
        1;
      const limit = Number(searchParams.get('limit')) || 40;
      const after = Number(searchParams.get('afterUuid'));
      const before = Number(searchParams.get('beforeUuid'));
      const contextBefore = pathname === '/books/ibn-kathir' ? 2 : 12;
      const start = after
        ? after + 1
        : before
          ? Math.max(1, before - limit)
          : Math.max(1, anchorUuid - contextBefore);
      const end = Math.min(
        studyBookSize,
        before ? before - 1 : start + limit - 1
      );
      const data = quranAyat.slice(start - 1, end).map((ayah) => ({
        _id: String(ayah.uuid),
        uuid: ayah.uuid,
        ayahNumber: ayah.sno,
        surahId: String(ayah.surahId),
        surahStart: ayah.surahStart,
        content:
          pathname === '/books/ibn-kathir'
            ? {
                text: `<p>${studyPassageText(ayah.uuid)}</p><p>${'Commentary fixture for reading and comparison. '.repeat(12)}</p>`,
                tafsir: {
                  from: `${ayah.surahId}:${ayah.sno}`,
                  to: `${ayah.surahId}:${ayah.sno}`,
                  endUuid: ayah.uuid,
                  passageId: ayah.uuid,
                },
              }
            : { text: studyPassageText(ayah.uuid) },
        passage: {
          uuid: ayah.uuid,
          ayahNumber: ayah.sno,
          divisions: {
            surah: ayah.surahId,
            juz: ayah.juzId,
            manzil: ayah.manzil,
            hizb: Math.ceil(ayah.hizbQuarter / 4),
            ruku: ayah.ruku,
          },
          starts: [],
        },
      }));
      return route.fulfill({
        json: {
          data,
          ...(!after && !before && { anchorUuid }),
          hasNext: end < studyBookSize,
          hasPrevious: start > 1,
          nextCursor: end,
          prevCursor: start,
        },
      });
    }
    return route.fallback();
  });
  return {
    scaleFiles,
    config,
    document: () => savedDocument,
    annotations: () => annotations,
    annotationPages: () => annotationPages,
    bookPages: () => bookPages,
    holdAnnotationSave() {
      const { promise, resolve } = Promise.withResolvers<void>();
      annotationGate = promise;
      return () => {
        annotationGate = undefined;
        resolve();
      };
    },
  };
}
