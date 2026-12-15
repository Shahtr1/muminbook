import type { QuranDivisionType, QuranStructure } from '@muminbook/core';
import type { Resource } from '@muminbook/web/files/types';
import type {
  Juz,
  QuranDivision,
  QuranDivisionSelection,
  Surah,
} from '@muminbook/web/reading/types';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useOpenFile } from './hooks/useOpenFile';
import { useWorkspaceConfig } from './hooks/useWorkspaceConfig';
import {
  findSavedPosition,
  legacyPanePositions,
  panelPositionIdentity,
  positionKey,
} from './workspacePositionKey';
import type {
  Direction,
  Suhuf,
  SuhufConfig,
  SuhufLayout,
  SuhufPanel,
  SuhufPosition,
  SuhufReadingFileSettings,
  WorkspaceFocusMode,
} from './types';
import {
  closePaneTab,
  fileTabId,
  focusPane,
  followWorkspaceSelection,
  getWorkspacePanels,
  legacyReadingFiles,
  moveWorkspaceTab,
  openWorkspaceTab,
  readingFileKey,
  selectPaneTab,
  sidebarForPanel,
} from './workspaceTabs';

interface WorkspaceData {
  suhuf: Suhuf;
  surahs: Surah[];
  juzList: Juz[];
  manzils: QuranDivision[];
  hizbs: QuranDivision[];
  rukus: QuranDivision[];
  quranStructure: QuranStructure | undefined;
}

interface WorkspaceContext extends WorkspaceData {
  layout: SuhufLayout;
  panels: SuhufPanel[];
  updateLayout: (layout: SuhufLayout) => void;
  readingFiles: Record<string, SuhufReadingFileSettings>;
  updateReadingFile: (
    source: string,
    edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings
  ) => void;
  recordPosition: (key: string, position: SuhufPosition) => void;
  getLocalPosition: (key: string) => SuhufPosition | undefined;
  recitationJump?: {
    direction: Direction;
    tabId: string;
    position: SuhufPosition;
    revision: number;
  };
  jumpToRecitation: (
    direction: Direction,
    tabId: string,
    position: SuhufPosition
  ) => void;
  openRecitationForFollowing: (direction: Direction, tabId: string) => void;
  toggleSplit: () => void;
  toggleLeftSidebar: () => void;
  toggleBottomPanel: () => void;
  showReadingToolbars: boolean;
  toggleReadingToolbars: () => void;
  openFile: ReturnType<typeof useOpenFile>;
  activePersonalFileId: string | undefined;
  fileTreeFolders: SuhufConfig['fileTreeFolders'];
  setFileTreeFolderExpanded: (id: string, expanded: boolean) => void;
  openPersonalFile: (file: Resource) => void;
  focusPanel: (direction: Direction, followSelection?: boolean) => void;
  selectTab: (direction: Direction, id: string) => void;
  closeTab: (direction: Direction, id: string) => void;
  selectDivision: (
    direction: Direction,
    division: QuranDivisionSelection
  ) => void;
  selectDivisionFilter: (direction: Direction, type: QuranDivisionType) => void;
  moveTab: (direction: Direction) => void;
  focusMode: WorkspaceFocusMode;
  setFocusMode: (mode: WorkspaceFocusMode) => void;
}

type WorkspaceFocus =
  | { mode: 'reader'; showToolbars: boolean }
  | { mode: Exclude<WorkspaceFocusMode, 'reader'> };

const SuhufWorkspaceContext = createContext<WorkspaceContext | null>(null);

export function SuhufProvider({
  children,
  ...data
}: WorkspaceData & { children: ReactNode }) {
  const { suhuf } = data;
  const { saveConfig, recordPosition, getLocalPosition } = useWorkspaceConfig(
    suhuf._id
  );
  const queryClient = useQueryClient();
  const toast = useXToast();
  const currentConfig = useCallback(
    () =>
      queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id])?.config ??
      suhuf.config,
    [queryClient, suhuf._id, suhuf.config]
  );
  const updateConfig = useCallback(
    (change: SuhufConfig) => {
      const current = currentConfig();
      const patch = followWorkspaceSelection(current, change);
      const migrated = legacyReadingFiles(current);
      const additions = Object.entries(migrated);
      const legacySidebar = current?.layout?.reading?.length;
      if (!additions.length && !legacySidebar) {
        saveConfig(patch);
        return;
      }
      const readingFiles = { ...patch.readingFiles };
      for (const [key, fields] of additions) {
        readingFiles[key] = { ...fields, ...readingFiles[key] };
      }
      saveConfig({
        ...patch,
        ...(legacySidebar && { layout: { ...patch.layout, reading: [] } }),
        readingFiles,
      });
    },
    [currentConfig, saveConfig]
  );
  const subscribeToConfig = useCallback(
    (onChange: () => void) =>
      queryClient.getQueryCache().subscribe(({ query }) => {
        if (query.queryKey[0] === 'suhuf' && query.queryKey[1] === suhuf._id)
          onChange();
      }),
    [queryClient, suhuf._id]
  );
  // Keep the optimistic cache update and the end of the drag preview in the same render.
  const config = useSyncExternalStore(
    subscribeToConfig,
    currentConfig,
    currentConfig
  );
  const layout = config?.layout ?? {};
  const panels = getWorkspacePanels(config);
  const activePanel = panels.find(({ active }) => active);
  const readingFiles = { ...config?.readingFiles };
  for (const [key, migrated] of Object.entries(legacyReadingFiles(config))) {
    readingFiles[key] = { ...migrated, ...readingFiles[key] };
  }
  const [focus, setFocus] = useState<WorkspaceFocus>({ mode: null });
  const [recitationJump, setRecitationJump] =
    useState<WorkspaceContext['recitationJump']>();
  const openFile = useOpenFile(suhuf._id, updateConfig);

  function updateReadingFile(
    source: string,
    edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings
  ) {
    const current = currentConfig();
    const key = readingFileKey(source);
    const settings = {
      ...legacyReadingFiles(current)[key],
      ...current?.readingFiles?.[key],
    };
    updateConfig({ readingFiles: { [key]: edit(settings) } });
  }

  function openPersonalFile(file: Resource) {
    const result = openWorkspaceTab(currentConfig(), {
      id: fileTabId(file._id),
      fileType: 'user',
      source: file._id,
      name: file.name,
    });
    if (!result) {
      toast.error({
        message: 'Close a tab in this pane before opening another.',
      });
      return;
    }
    if (result.patch) updateConfig(result.patch);
  }

  function focusPanel(direction: Direction, followSelection = false) {
    const config = currentConfig();
    const current = getWorkspacePanels(config);
    if (
      current.some((panel) => panel.direction === direction && panel.active)
    ) {
      if (followSelection) {
        const { layout } = followWorkspaceSelection(
          config,
          { panels: current },
          true
        );
        if (layout) updateConfig({ layout });
      }
      return;
    }
    updateConfig({ panels: focusPane(current, direction) });
  }

  function editPanel(
    direction: Direction,
    edit: (panel: SuhufPanel) => SuhufPanel
  ) {
    const current = getWorkspacePanels(currentConfig());
    const updated = current.map((panel) =>
      panel.direction === direction ? edit(panel) : panel
    );
    updateConfig({ panels: focusPane(updated, direction) });
  }

  const updateLayout = useCallback(
    (partial: SuhufLayout) => updateConfig({ layout: partial }),
    [updateConfig]
  );

  function revealRecitationTab(direction: Direction, tabId: string) {
    const current = currentConfig();
    const currentPanels = getWorkspacePanels(current);
    const destination = currentPanels.find(
      (pane) => pane.direction === direction
    );
    if (!destination?.tabs?.some(({ id }) => id === tabId)) return false;

    const showSplit = direction === 'right' && !current?.layout?.isSplit;
    if (!destination.active || destination.activeTabId !== tabId || showSplit) {
      updateConfig({
        panels: focusPane(
          currentPanels.map((pane) =>
            pane === destination ? selectPaneTab(pane, tabId) : pane
          ),
          direction
        ),
        ...(showSplit && { layout: { isSplit: true } }),
      });
    }
    return true;
  }

  function toggleSplit() {
    const current = currentConfig();
    const isSplit = !current?.layout?.isSplit;
    updateConfig({
      layout: { isSplit },
      ...(!isSplit && {
        panels: focusPane(getWorkspacePanels(current), 'left'),
      }),
    });
  }

  const value: WorkspaceContext = {
    ...data,
    layout,
    panels,
    updateLayout,
    readingFiles,
    updateReadingFile,
    recordPosition,
    getLocalPosition,
    recitationJump,
    jumpToRecitation: (direction, tabId, position) => {
      if (!revealRecitationTab(direction, tabId)) return;
      setRecitationJump((previous) => ({
        direction,
        tabId,
        position,
        revision: (previous?.revision ?? 0) + 1,
      }));
    },
    openRecitationForFollowing: (direction, tabId) => {
      if (revealRecitationTab(direction, tabId)) setRecitationJump(undefined);
    },
    toggleSplit,
    toggleLeftSidebar: () => {
      const current = currentConfig();
      const isLeftTabOpen = !current?.layout?.isLeftTabOpen;
      const leftTab = sidebarForPanel(
        getWorkspacePanels(current).find(({ active }) => active)
      );
      updateLayout({
        isLeftTabOpen,
        ...(isLeftTabOpen && leftTab && { leftTab }),
      });
    },
    toggleBottomPanel: () =>
      updateLayout({
        isBottomTabOpen: !currentConfig()?.layout?.isBottomTabOpen,
      }),
    showReadingToolbars: focus.mode !== 'reader' || focus.showToolbars,
    toggleReadingToolbars: () =>
      setFocus((current) =>
        current.mode === 'reader'
          ? { ...current, showToolbars: !current.showToolbars }
          : current
      ),
    openFile,
    fileTreeFolders: config?.fileTreeFolders,
    setFileTreeFolderExpanded: (id, expanded) => {
      if (currentConfig()?.fileTreeFolders?.[id] !== expanded) {
        saveConfig({ fileTreeFolders: { [id]: expanded } });
      }
    },
    activePersonalFileId:
      activePanel?.fileType === 'user' ? activePanel.source : undefined,
    openPersonalFile,
    focusPanel,
    selectTab: (direction, id) => {
      setRecitationJump((current) =>
        current?.direction === direction ? undefined : current
      );
      editPanel(direction, (panel) => selectPaneTab(panel, id));
    },
    closeTab: (direction, id) => {
      setRecitationJump((current) =>
        current?.direction === direction && current.tabId === id
          ? undefined
          : current
      );
      editPanel(direction, (panel) => closePaneTab(panel, id));
    },
    moveTab: (direction) => {
      const config = currentConfig();
      const move = moveWorkspaceTab(config, direction);
      if (!move) {
        toast.error({
          message: 'Close a tab in the other pane before moving this one.',
        });
        return;
      }
      const source = getWorkspacePanels(config).find(
        (panel) => panel.direction === direction
      )!;
      const personalFile =
        move.tab.fileType === 'user' && move.tab.name && move.tab.source;
      const identity = personalFile
        ? ['file', personalFile]
        : panelPositionIdentity(source);
      const key = positionKey(identity);
      const position = findSavedPosition(
        config?.positions,
        identity,
        legacyPanePositions(direction, identity)
      );
      if (position && !getLocalPosition(key)) recordPosition(key, position);
      updateConfig(move.patch);
    },
    focusMode: focus.mode,
    setFocusMode: (mode) =>
      setFocus((current) => {
        if (current.mode === mode) return current;
        return mode === 'reader' ? { mode, showToolbars: true } : { mode };
      }),
    selectDivision: (direction, division) => {
      setRecitationJump((current) =>
        current?.direction === direction ? undefined : current
      );
      const source = getWorkspacePanels(currentConfig()).find(
        (panel) => panel.direction === direction
      )?.source;
      if (source)
        updateReadingFile(source, () => ({
          division,
          divisionFilter: division.divisionType,
        }));
    },
    selectDivisionFilter: (direction, divisionFilter) => {
      const source = getWorkspacePanels(currentConfig()).find(
        (panel) => panel.direction === direction
      )?.source;
      if (source) updateReadingFile(source, () => ({ divisionFilter }));
    },
  };

  return (
    <SuhufWorkspaceContext.Provider value={value}>
      {children}
    </SuhufWorkspaceContext.Provider>
  );
}

export function useSuhufWorkspaceContext() {
  const ctx = useContext(SuhufWorkspaceContext);
  if (!ctx)
    throw new Error(
      'useSuhufWorkspaceContext must be used inside SuhufProvider'
    );
  return ctx;
}
