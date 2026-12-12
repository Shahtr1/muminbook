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
import { panelPositionIdentity, positionKey } from './workspacePositionKey';
import type {
  Direction,
  Suhuf,
  SuhufLayout,
  SuhufPanel,
  SuhufPosition,
  WorkspaceFocusMode,
} from './types';
import {
  closePaneTab,
  fileTabId,
  focusPane,
  getWorkspacePanels,
  moveWorkspaceTab,
  openWorkspaceTab,
  selectPaneTab,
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
  recordPosition: (key: string, position: SuhufPosition) => void;
  getLocalPosition: (key: string) => SuhufPosition | undefined;
  toggleSplit: () => void;
  toggleLeftSidebar: () => void;
  toggleBottomPanel: () => void;
  showReadingToolbars: boolean;
  toggleReadingToolbars: () => void;
  openFile: ReturnType<typeof useOpenFile>;
  activePersonalFileId: string | undefined;
  openPersonalFile: (file: Resource) => void;
  focusPanel: (direction: Direction) => void;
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
  const {
    saveConfig: updateConfig,
    recordPosition,
    getLocalPosition,
  } = useWorkspaceConfig(suhuf._id);
  const queryClient = useQueryClient();
  const toast = useXToast();
  const currentConfig = useCallback(
    () =>
      queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id])?.config ??
      suhuf.config,
    [queryClient, suhuf._id, suhuf.config]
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
  const [focus, setFocus] = useState<WorkspaceFocus>({ mode: null });
  const openFile = useOpenFile(suhuf._id, updateConfig);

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

  function focusPanel(direction: Direction) {
    const current = getWorkspacePanels(currentConfig());
    if (current.some((panel) => panel.direction === direction && panel.active))
      return;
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
    recordPosition,
    getLocalPosition,
    toggleSplit,
    toggleLeftSidebar: () =>
      updateLayout({ isLeftTabOpen: !currentConfig()?.layout?.isLeftTabOpen }),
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
    activePersonalFileId:
      activePanel?.fileType === 'user' ? activePanel.source : undefined,
    openPersonalFile,
    focusPanel,
    selectTab: (direction, id) => {
      editPanel(direction, (panel) => selectPaneTab(panel, id));
    },
    closeTab: (direction, id) =>
      editPanel(direction, (panel) => closePaneTab(panel, id)),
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
        ? [direction, 'file', personalFile]
        : panelPositionIdentity(source);
      const key = positionKey(identity);
      const position = getLocalPosition(key) ?? config?.positions?.[key];
      if (position)
        recordPosition(
          positionKey([move.direction, ...identity.slice(1)]),
          position
        );
      updateConfig(move.patch);
    },
    focusMode: focus.mode,
    setFocusMode: (mode) =>
      setFocus((current) => {
        if (current.mode === mode) return current;
        return mode === 'reader' ? { mode, showToolbars: true } : { mode };
      }),
    selectDivision: (direction, division) =>
      editPanel(direction, (panel) =>
        selectPaneTab(
          {
            ...panel,
            tabs: panel.tabs?.map((tab) =>
              tab.id === panel.activeTabId
                ? {
                    ...tab,
                    division,
                    divisionFilter: division.divisionType,
                    scrollPosition: undefined,
                  }
                : tab
            ),
          },
          panel.activeTabId ?? null
        )
      ),
    selectDivisionFilter: (direction, divisionFilter) =>
      editPanel(direction, (panel) =>
        selectPaneTab(
          {
            ...panel,
            tabs: panel.tabs?.map((tab) =>
              tab.id === panel.activeTabId ? { ...tab, divisionFilter } : tab
            ),
          },
          panel.activeTabId ?? null
        )
      ),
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
