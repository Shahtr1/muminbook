import { describe, expect, it } from 'vitest';
import { QuranDivisionType } from '@muminbook/core';
import type { SuhufConfig, SuhufTab } from '../../types';
import { positionKey } from '../workspacePositionKey';
import {
  bookTabId,
  closePaneTab,
  fileTabId,
  focusPane,
  followWorkspaceSelection,
  getVisibleWorkspacePanels,
  getWorkspacePanels,
  legacyReadingFiles,
  maxPaneTabs,
  moveWorkspaceTab,
  openWorkspaceTab,
  positionsForTabsBeingLeft,
  readingFileKey,
  selectPaneTab,
} from '../workspaceTabs';

const book = (source: string): SuhufTab => ({
  id: bookTabId(source),
  fileType: 'reading',
  source,
});
const file = (source: string): SuhufTab => ({
  id: fileTabId(source),
  fileType: 'user',
  source,
  name: source,
});
const left = [book('sahih'), file('left.txt')];
const right = [book('indopak'), file('right.txt')];

it('opens a native document beside a book and preserves the book tab', () => {
  const config: SuhufConfig = {
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'sahih',
        tabs: [left[0]],
        activeTabId: left[0].id,
      },
    ],
  };
  const document = file('Study notes');
  const opening = openWorkspaceTab(config, document, { besideReading: true });
  expect(opening).toMatchObject({
    direction: 'right',
    patch: {
      layout: { isSplit: true },
      panels: [
        { direction: 'left', active: false, activeTabId: left[0].id },
        { direction: 'right', active: true, activeTabId: document.id },
      ],
    },
  });
  expect(
    openWorkspaceTab(opening?.patch, document, { besideReading: true })
  ).toEqual({
    direction: 'right',
    patch: undefined,
  });
});

it('reuses a trashed file tab when the workspace is at its limit', () => {
  const first = file('trashed-first');
  const second = file('trashed-second');
  const tabs = [first, second, book('sahih'), file('notes'), file('draft')];
  const config: SuhufConfig = {
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'user',
        tabs,
        activeTabId: first.id,
      },
    ],
  };
  const incoming = file('new-copy');

  expect(openWorkspaceTab(config, incoming)).toBeUndefined();
  const opened = openWorkspaceTab(config, incoming, {
    unavailableFileIds: [first.source!, second.source!],
  });
  expect(opened?.patch?.panels?.[0]).toMatchObject({
    tabs: [...tabs.slice(1), incoming],
    activeTabId: incoming.id,
  });
  expect(config.panels?.[0].tabs).toEqual(tabs);
});

it('hides trashed tabs in both panes without changing their saved selection', () => {
  const config: SuhufConfig = {
    layout: { isSplit: true },
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'user',
        activeTabId: left[1].id,
        tabs: left,
      },
      {
        direction: 'right',
        active: false,
        fileType: 'user',
        activeTabId: right[1].id,
        tabs: [right[1]],
      },
    ],
  };
  const visible = getVisibleWorkspacePanels(config, ['left.txt', 'right.txt']);
  expect(visible[0]).toMatchObject({
    tabs: [left[0]],
    activeTabId: left[0].id,
    fileType: 'reading',
  });
  expect(visible[1]).toMatchObject({
    tabs: [],
    activeTabId: null,
    fileType: 'none',
  });
  expect(
    getVisibleWorkspacePanels(config, []).map(({ activeTabId }) => activeTabId)
  ).toEqual([left[1].id, right[1].id]);
});

it('hides a legacy file tab and makes it available again after restore', () => {
  const config: SuhufConfig = {
    layout: {
      fileTabs: [{ id: 'trashed', name: 'Draft.txt' }],
      activeFileTab: 'trashed',
    },
    panels: [{ direction: 'left', active: true, fileType: 'none' }],
  };
  expect(getVisibleWorkspacePanels(config, ['trashed'])[0]).toMatchObject({
    tabs: [],
    fileType: 'none',
  });
  expect(getVisibleWorkspacePanels(config)[0]).toMatchObject({
    source: 'trashed',
    fileType: 'user',
  });
  const oldPanel: SuhufConfig = {
    panels: [
      { direction: 'left', active: true, fileType: 'user', fileId: 'trashed' },
    ],
  };
  expect(getVisibleWorkspacePanels(oldPanel, ['trashed'])[0]).toMatchObject({
    tabs: [],
    fileType: 'none',
  });
  expect(getVisibleWorkspacePanels(oldPanel)[0]).toMatchObject({
    source: 'trashed',
    fileType: 'user',
  });
});

it('saves the active book or file position when switching tabs', () => {
  const config: SuhufConfig = {
    layout: { isSplit: true },
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'sahih',
        tabs: left,
        activeTabId: left[0].id,
      },
      {
        direction: 'right',
        active: false,
        fileType: 'reading',
        source: 'indopak',
        tabs: right,
        activeTabId: right[0].id,
      },
    ],
  };
  const switched = {
    panels: config.panels!.map((panel) =>
      panel.direction === 'left' ? selectPaneTab(panel, left[1].id) : panel
    ),
  };
  expect(positionsForTabsBeingLeft(config, switched)).toEqual([
    positionKey(['reading', 'sahih', 'surah', 1]),
  ]);

  const closedFile = {
    panels: config.panels!.map((panel) =>
      panel.direction === 'left' ? closePaneTab(panel, left[0].id) : panel
    ),
  };
  expect(positionsForTabsBeingLeft(config, closedFile)).toEqual([
    positionKey(['reading', 'sahih', 'surah', 1]),
  ]);

  const fileActive = { ...config, panels: switched.panels };
  const closedActiveFile = {
    panels: fileActive.panels!.map((panel) =>
      panel.direction === 'left' ? closePaneTab(panel, left[1].id) : panel
    ),
  };
  expect(positionsForTabsBeingLeft(fileActive, closedActiveFile)).toEqual([
    positionKey(['file', 'left.txt']),
  ]);
});

it('saves the old division position when navigating to another division', () => {
  const config: SuhufConfig = {
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'sahih',
        tabs: [book('sahih')],
        activeTabId: bookTabId('sahih'),
      },
    ],
  };
  expect(
    positionsForTabsBeingLeft(config, {
      readingFiles: {
        [readingFileKey('sahih')]: {
          division: { divisionType: QuranDivisionType.Juz, divisionNumber: 2 },
        },
      },
    })
  ).toEqual([positionKey(['reading', 'sahih', 'surah', 1])]);
});

it('saves the active Connections source on switch, removal, or collapse', () => {
  const reading = {
    kind: 'book',
    source: 'sahih',
    name: 'Saheeh International',
  } as const;
  const document = { kind: 'file', source: 'notes', name: 'Notes' } as const;
  const config: SuhufConfig = {
    layout: { isBottomTabOpen: true, connectionTabs: [reading, document] },
  };

  expect(
    positionsForTabsBeingLeft(config, { layout: { bottomTab: 'file:notes' } })
  ).toEqual([positionKey(['connections', 'book', 'sahih'])]);
  expect(
    positionsForTabsBeingLeft(config, {
      layout: { connectionTabs: [document] },
    })
  ).toEqual([positionKey(['connections', 'book', 'sahih'])]);
  const fileOpen = { layout: { ...config.layout, bottomTab: 'file:notes' } };
  expect(
    positionsForTabsBeingLeft(fileOpen, { layout: { isBottomTabOpen: false } })
  ).toEqual([positionKey(['connections', 'file', 'notes'])]);
  expect(
    positionsForTabsBeingLeft(fileOpen, {
      layout: { connectionTabs: [document] },
    })
  ).toEqual([]);
});

it('switches an open sidebar to the selected pane document and respects a closed sidebar', () => {
  const config: SuhufConfig = {
    layout: { isLeftTabOpen: true, leftTab: 'files', isSplit: true },
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'user',
        tabs: left,
        activeTabId: left[1].id,
      },
      {
        direction: 'right',
        active: false,
        fileType: 'reading',
        tabs: right,
        activeTabId: right[0].id,
      },
    ],
  };
  const patch = { panels: focusPane(getWorkspacePanels(config), 'right') };
  expect(followWorkspaceSelection(config, patch)).toEqual({
    ...patch,
    layout: { leftTab: 'library' },
  });
  expect(
    followWorkspaceSelection(
      { ...config, layout: { ...config.layout, isLeftTabOpen: false } },
      patch
    )
  ).toBe(patch);

  const browsing = {
    ...config,
    layout: { ...config.layout, leftTab: 'library' },
  };
  const unchangedPane = { panels: getWorkspacePanels(browsing) };
  expect(followWorkspaceSelection(browsing, unchangedPane)).toBe(unchangedPane);
  expect(
    followWorkspaceSelection(browsing, unchangedPane, true).layout
  ).toEqual({ leftTab: 'files' });
});

it('gives the legacy sidebar to the active file and restores saved navigation after moving it', () => {
  const config: SuhufConfig = {
    layout: {
      reading: [{ direction: 'left', sidebar: 'list', sidebarOpen: true }],
    },
    panels: [
      {
        fileType: 'reading',
        active: true,
        direction: 'left',
        tabs: [book('indopak'), book('sahih')],
        activeTabId: bookTabId('indopak'),
      },
    ],
  };
  const key = readingFileKey('indopak');
  expect(legacyReadingFiles(config)).toEqual({
    [key]: { sidebar: 'list', sidebarOpen: true },
  });
  const division = { divisionType: QuranDivisionType.Juz, divisionNumber: 2 };
  const saved = {
    ...config,
    readingFiles: { [key]: { textScale: 120, division } },
  };
  const moved = moveWorkspaceTab(saved, 'left')!;
  expect(getWorkspacePanels({ ...saved, ...moved.patch })[1].division).toEqual(
    division
  );
});

const split: SuhufConfig = {
  layout: { isSplit: true },
  panels: [
    {
      active: true,
      direction: 'left',
      fileType: 'reading',
      tabs: left,
      activeTabId: left[0].id,
    },
    {
      active: false,
      direction: 'right',
      fileType: 'reading',
      tabs: right,
      activeTabId: right[0].id,
    },
  ],
};

describe('pane tab selection and persistence', () => {
  it.each([false, true])(
    'moves the current tab and reveals the destination (split initially %s)',
    (isSplit) => {
      const move = moveWorkspaceTab({ ...split, layout: { isSplit } }, 'left')!;
      expect(move.patch).toMatchObject({
        layout: { isSplit: true },
        panels: [
          { tabs: [left[1]], active: false, activeTabId: left[1].id },
          { tabs: [...right, left[0]], active: true, activeTabId: left[0].id },
        ],
      });
      expect(
        moveWorkspaceTab(move.patch, 'right')?.patch.panels[0]
      ).toMatchObject({
        tabs: [left[1], left[0]],
        active: true,
        activeTabId: left[0].id,
      });
    }
  );

  it('moves to an existing copy without duplicating it and refuses a full destination', () => {
    const panels = split.panels!;
    const full = Array.from({ length: maxPaneTabs }, (_, index) =>
      file(`file-${index}.txt`)
    );
    expect(
      moveWorkspaceTab(
        {
          ...split,
          panels: [panels[0], { ...panels[1], tabs: full }],
        },
        'left'
      )
    ).toBeUndefined();
    const existing = [...full.slice(1), left[0]];
    const move = moveWorkspaceTab(
      {
        ...split,
        panels: [panels[0], { ...panels[1], tabs: existing }],
      },
      'left'
    );
    expect(move?.patch.panels[1]).toMatchObject({
      tabs: existing,
      activeTabId: left[0].id,
    });
  });

  it.each([book('new-book'), file('new-file.txt')])(
    'opens a new document in the selected pane and preserves the other tab list (%j)',
    (tab) => {
      const config = {
        ...split,
        panels: split.panels!.map((panel) => ({
          ...panel,
          active: panel.direction === 'right',
        })),
      };
      const result = openWorkspaceTab(config, tab)!;
      expect(result.direction).toBe('right');
      expect(result.patch?.panels?.[0].tabs).toEqual(left);
      expect(result.patch?.panels?.[1]).toMatchObject({
        active: true,
        activeTabId: tab.id,
        tabs: [...right, tab],
      });
    }
  );

  it.each(right)(
    'focuses the pane that already contains the document without duplicating it (%j)',
    (tab) => {
      const result = openWorkspaceTab(split, tab)!;
      expect(result.direction).toBe('right');
      expect(result.patch?.panels?.[0].active).toBe(false);
      expect(result.patch?.panels?.[1]).toMatchObject({
        active: true,
        activeTabId: tab.id,
        tabs: right,
      });
    }
  );

  it('reveals existing tabs without a server write and reopens a hidden pane if needed', () => {
    expect(openWorkspaceTab(split, left[0])).toEqual({
      direction: 'left',
      patch: undefined,
    });
    expect(
      openWorkspaceTab({ ...split, layout: { isSplit: false } }, right[1])
    ).toMatchObject({
      direction: 'right',
      patch: {
        layout: { isSplit: true },
        panels: [{ active: false }, { active: true, activeTabId: right[1].id }],
      },
    });
  });

  it('migrates legacy global file tabs and mirrors the active book or file for older clients', () => {
    const panels = getWorkspacePanels({
      layout: {
        fileTabs: [{ id: 'notes', name: 'Notes.txt' }],
        activeFileTab: 'notes',
      },
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'reading',
          source: 'sahih',
        },
      ],
    });
    expect(panels[0]).toMatchObject({
      activeTabId: 'file:notes',
      source: 'notes',
      tabs: [book('sahih'), { id: 'file:notes', name: 'Notes.txt' }],
    });
    expect(panels[1].tabs).toEqual([]);
    const next = closePaneTab(panels[0], 'file:notes');
    expect(next).toMatchObject({
      activeTabId: 'book:sahih',
      fileType: 'reading',
      source: 'sahih',
    });
    expect(closePaneTab(next, 'book:sahih')).toMatchObject({
      activeTabId: null,
      fileType: 'none',
      tabs: [],
    });
  });

  it('falls back from stale selection and never evicts tabs at the pane limit', () => {
    const tabs = Array.from({ length: maxPaneTabs }, (_, index) =>
      file(`file-${index}.txt`)
    );
    const config: SuhufConfig = {
      panels: [
        {
          active: false,
          direction: 'left',
          fileType: 'none',
          tabs,
          activeTabId: 'stale',
        },
      ],
    };
    expect(getWorkspacePanels(config)[0]).toMatchObject({
      active: true,
      activeTabId: tabs[0].id,
    });
    expect(openWorkspaceTab(config, book('new-book'))).toBeUndefined();
    expect(
      openWorkspaceTab(config, tabs[5])?.patch?.panels?.[0].activeTabId
    ).toBe(tabs[5].id);
  });

  it('counts books and files in both panes, including a hidden pane', () => {
    const existing = book('sahih');
    const left = [existing, file('left.txt')];
    const right = [file('right.txt'), book('indopak'), file('hidden.txt')];
    const config: SuhufConfig = {
      layout: { isSplit: false },
      panels: [
        { active: true, direction: 'left', fileType: 'reading', tabs: left },
        { active: false, direction: 'right', fileType: 'user', tabs: right },
      ],
    };
    const incoming = file('extra.txt');
    expect(openWorkspaceTab(config, incoming)).toBeUndefined();
    expect(openWorkspaceTab(config, right[2])?.direction).toBe('right');
    const panels = getWorkspacePanels(config);
    panels[1] = closePaneTab(panels[1], right[2].id);
    expect(openWorkspaceTab({ ...config, panels }, incoming)?.direction).toBe(
      'left'
    );
  });
});
