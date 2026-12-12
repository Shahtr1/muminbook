import type { QuranStructure } from '@muminbook/core';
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
  type ReactNode,
} from 'react';
import { useOpenFile } from './hooks/useOpenFile';
import { useWorkspaceConfig } from './hooks/useWorkspaceConfig';
import type {
  Direction,
  Suhuf,
  SuhufLayout,
  SuhufPanel,
  SuhufPosition,
} from './types';
import {
  closePaneTab,
  fileTabId,
  focusPane,
  getWorkspacePanels,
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
  revealRequests: Record<Direction, number>;
}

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
  const layout = suhuf.config?.layout ?? {};
  const panels = getWorkspacePanels(suhuf.config);
  const activePanel = panels.find(({ active }) => active);
  const [revealRequests, setRevealRequests] = useState({ left: 0, right: 0 });
  const revealTab = useCallback((direction: Direction) => {
    setRevealRequests((requests) => ({
      ...requests,
      [direction]: requests[direction] + 1,
    }));
  }, []);
  const openFile = useOpenFile(suhuf._id, revealTab, updateConfig);

  function currentConfig() {
    return (
      queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id])?.config ??
      suhuf.config
    );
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
    revealTab(result.direction);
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
    openFile,
    activePersonalFileId:
      activePanel?.fileType === 'user' ? activePanel.source : undefined,
    openPersonalFile,
    focusPanel,
    selectTab: (direction, id) =>
      editPanel(direction, (panel) => selectPaneTab(panel, id)),
    closeTab: (direction, id) =>
      editPanel(direction, (panel) => closePaneTab(panel, id)),
    selectDivision: (direction, division) =>
      editPanel(direction, (panel) =>
        selectPaneTab(
          {
            ...panel,
            tabs: panel.tabs?.map((tab) =>
              tab.id === panel.activeTabId
                ? { ...tab, division, scrollPosition: undefined }
                : tab
            ),
          },
          panel.activeTabId ?? null
        )
      ),
    revealRequests,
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
