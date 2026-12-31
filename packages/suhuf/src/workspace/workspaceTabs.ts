import { maxSuhufFileTabs } from '@muminbook/core';
import {
  activeConnectionSource,
  connectionId,
} from '../connections/connections';
import {
  connectionPositionIdentity,
  positionKey,
  sourcePositionIdentity,
} from './workspacePositionKey';
import type {
  Direction,
  SuhufConfig,
  SuhufPanel,
  SuhufReadingFileSettings,
  SuhufTab,
} from '../types';

export const maxPaneTabs = 50;
export const bookTabId = (source: string) => `book:${source}`;
export const fileTabId = (id: string) => `file:${id}`;
export const readingFileKey = (
  source: string,
  area: 'main' | 'connections' = 'main'
) =>
  positionKey(
    area === 'connections' ? ['connections', 'book', source] : ['book', source]
  );

export function getActivePaneTab(panel: SuhufPanel) {
  return panel.tabs?.find(({ id }) => id === panel.activeTabId);
}

export function selectPaneTab(
  panel: SuhufPanel,
  tabId: string | null
): SuhufPanel {
  const selected = panel.tabs?.find(({ id }) => id === tabId);
  return {
    ...panel,
    activeTabId: selected?.id ?? null,
    // Keep the selected document available to clients that predate pane tabs.
    fileType: selected?.fileType ?? 'none',
    source: selected?.source,
    division: selected?.division,
    divisionFilter: selected?.divisionFilter,
    scrollPosition: selected?.scrollPosition,
  };
}

function fromLegacyPanel(panel: SuhufPanel): SuhufTab[] {
  const { fileType, source, division, divisionFilter, scrollPosition } = panel;
  if (fileType === 'reading' && source) {
    return [
      {
        id: bookTabId(source),
        fileType,
        source,
        division,
        divisionFilter,
        scrollPosition,
      },
    ];
  }
  if (fileType === 'user') {
    const fileId = source ?? panel.fileId;
    return fileId
      ? [{ id: fileTabId(fileId), fileType, source: fileId, scrollPosition }]
      : [{ id: 'editor', fileType, scrollPosition }];
  }
  return [];
}

export function getWorkspacePanels(config?: SuhufConfig) {
  const leftHasFocus =
    !config?.layout?.isSplit ||
    !config.panels?.some(
      ({ direction, active }) => direction === 'right' && active
    );
  const panels = (['left', 'right'] as const).map((direction) => {
    const stored = config?.panels?.find(
      (panel) => panel.direction === direction
    );
    const panel: SuhufPanel = {
      fileType: 'none',
      ...stored,
      direction,
      active: direction === (leftHasFocus ? 'left' : 'right'),
    };
    if (panel.tabs) {
      const selected =
        panel.activeTabId === null
          ? null
          : (getActivePaneTab(panel)?.id ?? panel.tabs[0]?.id ?? null);
      return selectPaneTab(panel, selected);
    }

    const tabs = fromLegacyPanel(panel);
    // The first version of file tabs put all personal files above the split.
    const legacyFiles =
      direction === 'left' ? (config?.layout?.fileTabs ?? []) : [];
    const savedFile = config?.layout?.activeFileTab;
    const activeTabId = legacyFiles.some(({ id }) => id === savedFile)
      ? fileTabId(savedFile!)
      : (tabs[0]?.id ?? null);
    for (const { id, name } of legacyFiles) {
      const saved = tabs.find((tab) => tab.id === fileTabId(id));
      if (saved) saved.name = name;
      else tabs.push({ id: fileTabId(id), fileType: 'user', source: id, name });
    }
    return selectPaneTab({ ...panel, tabs }, activeTabId);
  });
  return panels.map((panel) => applyReadingFileSettings(panel, config));
}

function applyReadingFileSettings(panel: SuhufPanel, config?: SuhufConfig) {
  if (panel.fileType !== 'reading' || !panel.source) return panel;
  const settings = config?.readingFiles?.[readingFileKey(panel.source)];
  if (!settings) return panel;
  return {
    ...panel,
    division: settings.division ?? panel.division,
    divisionFilter: settings.divisionFilter ?? panel.divisionFilter,
  };
}

export function getVisibleWorkspacePanels(
  config?: SuhufConfig,
  unavailableFileIds?: readonly string[]
) {
  const panels = getWorkspacePanels(config);
  if (!unavailableFileIds?.length) return panels;
  const unavailable = new Set(unavailableFileIds);
  return panels.map((panel) => {
    const tabs = panel.tabs?.filter(
      (tab) =>
        tab.fileType !== 'user' || !tab.source || !unavailable.has(tab.source)
    );
    if (tabs?.length === panel.tabs?.length) return panel;
    const active = tabs?.find((tab) => tab.id === panel.activeTabId);
    if (active || !panel.activeTabId) return { ...panel, tabs };
    return applyReadingFileSettings(
      selectPaneTab({ ...panel, tabs }, tabs?.[0]?.id ?? null),
      config
    );
  });
}

export function legacyReadingFiles(config?: SuhufConfig) {
  const migrated: Record<string, SuhufReadingFileSettings> = {};
  for (const panel of getWorkspacePanels(config)) {
    const layout = config?.layout?.reading?.find(
      ({ direction }) => direction === panel.direction
    );
    for (const tab of panel.tabs ?? []) {
      if (tab.fileType !== 'reading' || !tab.source) continue;
      const key = readingFileKey(tab.source);
      const saved = config?.readingFiles?.[key];
      const settings: SuhufReadingFileSettings = {};
      if (!saved?.division && tab.division) settings.division = tab.division;
      if (!saved?.divisionFilter && tab.divisionFilter)
        settings.divisionFilter = tab.divisionFilter;
      // The pane-wide sidebar belonged to the file that was active when saved.
      if (tab.id === panel.activeTabId && !saved?.sidebar && layout) {
        const { sidebar, sidebarOpen } = layout;
        if (
          sidebar === 'list' ||
          sidebar === 'comments' ||
          sidebar === 'highlights' ||
          sidebar === 'bookmarks'
        ) {
          settings.sidebar = sidebar;
          settings.sidebarOpen = sidebarOpen ?? false;
        }
      }
      if (Object.keys(settings).length) migrated[key] = settings;
    }
  }
  return migrated;
}
export function focusPane(panels: SuhufPanel[], direction: Direction) {
  return panels.map((panel) => ({
    ...panel,
    active: panel.direction === direction,
  }));
}

export function sidebarForPanel(panel?: SuhufPanel) {
  if (panel?.source) return panel.fileType === 'reading' ? 'library' : 'files';
}

export function followWorkspaceSelection(
  current: SuhufConfig | undefined,
  patch: SuhufConfig,
  reselected = false
): SuhufConfig {
  if (!patch.panels || !current?.layout?.isLeftTabOpen) return patch;

  const previous = getWorkspacePanels(current).find(({ active }) => active);
  const layout = { ...current.layout, ...patch.layout };
  const next = getWorkspacePanels({
    ...current,
    panels: patch.panels,
    layout,
  }).find(({ active }) => active);
  const leftTab = sidebarForPanel(next);
  if (!layout.isLeftTabOpen || !leftTab || !next) return patch;
  if (
    !reselected &&
    next.direction === previous?.direction &&
    next.activeTabId === previous.activeTabId
  )
    return patch;

  return layout.leftTab === leftTab
    ? patch
    : { ...patch, layout: { ...patch.layout, leftTab } };
}

export function openPaneTab(panel: SuhufPanel, tab: SuhufTab) {
  const tabs = panel.tabs ?? [];
  const existing = tabs.find(({ id }) => id === tab.id);
  if (!existing && tabs.length >= maxPaneTabs) return undefined;
  if (
    panel.activeTabId === tab.id &&
    existing &&
    (!tab.name || tab.name === existing.name)
  )
    return panel;
  return selectPaneTab(
    {
      ...panel,
      tabs: existing
        ? tabs.map((entry) =>
            entry.id === tab.id && tab.name
              ? { ...entry, name: tab.name }
              : entry
          )
        : [...tabs, tab],
    },
    tab.id
  );
}

export function openWorkspaceTab(
  config: SuhufConfig | undefined,
  tab: SuhufTab,
  {
    besideReading = false,
    preferredDirection,
    unavailableFileIds = [],
  }: {
    besideReading?: boolean;
    preferredDirection?: Direction;
    unavailableFileIds?: readonly string[];
  } = {}
) {
  let panels = getWorkspacePanels(config);
  const hasTab = (panel: SuhufPanel) =>
    panel.tabs?.some(({ id }) => id === tab.id);
  const savedTabs = panels.flatMap(({ tabs }) => tabs ?? []);
  const slotsNeeded = savedTabs.length + 1 - maxSuhufFileTabs;
  if (!panels.some(hasTab) && slotsNeeded > 0) {
    const unavailable = new Set(unavailableFileIds);
    const trashed = savedTabs.flatMap(({ fileType, source }) =>
      fileType === 'user' && source && unavailable.has(source) ? [source] : []
    );
    if (trashed.length < slotsNeeded) return undefined;
    // Keep saved tabs for restoration until their slots are needed by an open file.
    panels = getVisibleWorkspacePanels(config, trashed.slice(0, slotsNeeded));
  }
  const focused = panels.find(({ active }) => active)!;
  const other = panels.find((panel) => panel !== focused);
  const destination =
    (hasTab(focused) ? focused : panels.find(hasTab)) ??
    panels.find(({ direction }) => direction === preferredDirection) ??
    (besideReading && focused.fileType === 'reading' && focused.source && other
      ? other
      : focused);
  const next = openPaneTab(destination, tab);
  if (!next) return undefined;
  const { direction } = destination;
  const showSplit =
    (direction === 'right' || destination !== focused) &&
    !config?.layout?.isSplit;
  const patch: SuhufConfig | undefined =
    next === destination && destination.active
      ? undefined
      : {
          ...(showSplit && { layout: { isSplit: true } }),
          panels: focusPane(
            panels.map((panel) => (panel === destination ? next : panel)),
            direction
          ),
        };
  return { direction, patch };
}

export function positionsForTabsBeingLeft(
  config: SuhufConfig | undefined,
  patch: SuhufConfig
) {
  const readingFiles = {
    ...config?.readingFiles,
    ...Object.fromEntries(
      Object.entries(patch.readingFiles ?? {}).map(([key, settings]) => [
        key,
        { ...config?.readingFiles?.[key], ...settings },
      ])
    ),
  };
  const layout = { ...config?.layout, ...patch.layout };
  const current = getWorkspacePanels(config);
  const next = getWorkspacePanels({
    ...config,
    ...patch,
    layout,
    readingFiles,
  });
  const positions = current.flatMap((panel, index) => {
    const nextPanel = next[index];
    if (!panel.activeTabId || !nextPanel) return [];
    const hidesRightPane =
      config?.layout?.isSplit &&
      patch.layout?.isSplit === false &&
      panel.direction === 'right';
    return hidesRightPane ||
      panel.activeTabId !== nextPanel.activeTabId ||
      positionKey(sourcePositionIdentity(panel)) !==
        positionKey(sourcePositionIdentity(nextPanel))
      ? [positionKey(sourcePositionIdentity(panel))]
      : [];
  });
  const source = activeConnectionSource(config?.layout);
  const nextSource = activeConnectionSource(layout);
  if (
    source &&
    (patch.layout?.isBottomTabOpen === false ||
      !nextSource ||
      connectionId(source) !== connectionId(nextSource))
  )
    positions.push(positionKey(connectionPositionIdentity(source)));
  return positions;
}

export function closePaneTab(panel: SuhufPanel, id: string) {
  const tabs = panel.tabs ?? [];
  const index = tabs.findIndex((tab) => tab.id === id);
  if (index < 0) return panel;
  const remaining = tabs.filter((tab) => tab.id !== id);
  const selected =
    panel.activeTabId === id
      ? ((remaining[index] ?? remaining[index - 1])?.id ?? null)
      : (panel.activeTabId ?? null);
  return selectPaneTab({ ...panel, tabs: remaining }, selected);
}

export function moveWorkspaceTab(
  config: SuhufConfig | undefined,
  from: Direction
) {
  const panels = getWorkspacePanels(config);
  const source = panels.find(({ direction }) => direction === from)!;
  const target = panels.find(({ direction }) => direction !== from)!;
  const tab = getActivePaneTab(source);
  if (!tab) return;
  const destination = openPaneTab(target, tab);
  if (!destination) return;
  return {
    tab,
    direction: target.direction,
    patch: {
      layout: { isSplit: true },
      panels: focusPane(
        panels.map((panel) =>
          panel.direction === from ? closePaneTab(source, tab.id) : destination
        ),
        target.direction
      ),
    },
  };
}
