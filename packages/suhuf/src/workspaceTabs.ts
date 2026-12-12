import type { Direction, SuhufConfig, SuhufPanel, SuhufTab } from './types';

export const maxPaneTabs = 50;
export const bookTabId = (source: string) => `book:${source}`;
export const fileTabId = (id: string) => `file:${id}`;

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
    return [{ id: 'editor', fileType, scrollPosition }];
  }
  return [];
}

export function getWorkspacePanels(config?: SuhufConfig) {
  const leftHasFocus =
    !config?.layout?.isSplit ||
    !config.panels?.some(
      ({ direction, active }) => direction === 'right' && active
    );
  return (['left', 'right'] as const).map((direction) => {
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
    tabs.push(
      ...legacyFiles.map<SuhufTab>(({ id, name }) => ({
        id: fileTabId(id),
        fileType: 'user',
        source: id,
        name,
      }))
    );
    return selectPaneTab({ ...panel, tabs }, activeTabId);
  });
}

export function focusPane(panels: SuhufPanel[], direction: Direction) {
  return panels.map((panel) => ({
    ...panel,
    active: panel.direction === direction,
  }));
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
  tab: SuhufTab
) {
  const panels = getWorkspacePanels(config);
  const focused = panels.find(({ active }) => active)!;
  const hasTab = (panel: SuhufPanel) =>
    panel.tabs?.some(({ id }) => id === tab.id);
  const destination = hasTab(focused)
    ? focused
    : (panels.find(hasTab) ?? focused);
  const next = openPaneTab(destination, tab);
  if (!next) return undefined;
  const { direction } = destination;
  const showSplit = direction === 'right' && !config?.layout?.isSplit;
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
