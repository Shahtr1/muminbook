import type { Juz, QuranDivision, Surah } from '@muminbook/web/reading/types';
import type { QuranStructure } from '@muminbook/core';
import type { Suhuf, SuhufConfig, SuhufLayout, SuhufPanel } from './types';
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { useUpdateSuhufConfig } from './hooks/useUpdateSuhufConfig';
import { useOpenFile } from './hooks/useOpenFile';
import type { Resource } from '@muminbook/web/files/types';
import { useQueryClient } from '@tanstack/react-query';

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
  updatePanels: (panels: SuhufPanel[]) => void;
  updatePositions: (positions: SuhufConfig['positions']) => void;
  toggleSplit: () => void;
  toggleLeftSidebar: () => void;
  toggleBottomPanel: () => void;
  openFile: ReturnType<typeof useOpenFile>;
  personalFiles: NonNullable<SuhufLayout['fileTabs']>;
  activePersonalFileId: string | undefined;
  setActivePersonalFileId: (id: string | undefined) => void;
  openPersonalFile: (file: Resource) => void;
  closePersonalFile: (id: string) => void;
}

const SuhufWorkspaceContext = createContext<WorkspaceContext | null>(null);

export const SuhufProvider = ({
  suhuf,
  children,
  surahs,
  juzList,
  manzils,
  hizbs,
  rukus,
  quranStructure,
}: WorkspaceData & { children: ReactNode }) => {
  const { mutate: updateConfig } = useUpdateSuhufConfig(suhuf._id);
  const openFile = useOpenFile(suhuf._id);
  const queryClient = useQueryClient();

  const openPersonalFile = (file: Resource) => {
    const files = getFileLayout().fileTabs ?? [];
    const tab = { id: file._id, name: file.name };
    const fileTabs = files.some(({ id }) => id === tab.id)
      ? files.map((entry) => (entry.id === tab.id ? tab : entry))
      : [...files.slice(-49), tab];
    updateLayout({ fileTabs, activeFileTab: tab.id });
  };

  const closePersonalFile = (id: string) => {
    const current = getFileLayout();
    updateLayout({
      fileTabs: current.fileTabs?.filter((tab) => tab.id !== id) ?? [],
      ...(current.activeFileTab === id && { activeFileTab: null }),
    });
  };

  const layout = suhuf?.config?.layout || {};
  const panels = suhuf?.config?.panels || [];

  function getFileLayout() {
    return (
      queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id])?.config?.layout ??
      {}
    );
  }

  // Send only partial layout
  const updateLayout = useCallback(
    (partial: SuhufLayout) => {
      updateConfig({
        layout: partial,
      });
    },
    [updateConfig]
  );

  const updatePanels = useCallback(
    (newPanels: SuhufPanel[]) => {
      updateConfig({ panels: newPanels });
    },
    [updateConfig]
  );

  const updatePositions = useCallback(
    (positions: SuhufConfig['positions']) => updateConfig({ positions }),
    [updateConfig]
  );

  const toggleSplit = useCallback(() => {
    const next = !layout.isSplit;

    if (!next && panels.length) {
      const resetPanels = panels.map((p, i) => ({
        ...p,
        active: i === 0,
      }));

      updateConfig({
        layout: { isSplit: next },
        panels: resetPanels,
      });

      return;
    }

    updateLayout({ isSplit: next });
  }, [layout.isSplit, panels, updateLayout, updateConfig]);

  const toggleLeftSidebar = useCallback(() => {
    updateLayout({ isLeftTabOpen: !layout.isLeftTabOpen });
  }, [layout.isLeftTabOpen, updateLayout]);

  const toggleBottomPanel = useCallback(() => {
    updateLayout({ isBottomTabOpen: !layout.isBottomTabOpen });
  }, [layout.isBottomTabOpen, updateLayout]);

  const value = {
    suhuf,
    layout,
    panels,
    surahs,
    juzList,
    manzils,
    hizbs,
    rukus,
    quranStructure,
    updateLayout,
    updatePanels,
    toggleSplit,
    toggleLeftSidebar,
    toggleBottomPanel,
    openFile,
    personalFiles: layout.fileTabs ?? [],
    activePersonalFileId: layout.activeFileTab ?? undefined,
    setActivePersonalFileId: (id: string | undefined) =>
      updateLayout({ activeFileTab: id ?? null }),
    openPersonalFile,
    closePersonalFile,
    updatePositions,
  };

  return (
    <SuhufWorkspaceContext.Provider value={value}>
      {children}
    </SuhufWorkspaceContext.Provider>
  );
};

export const useSuhufWorkspaceContext = () => {
  const ctx = useContext(SuhufWorkspaceContext);
  if (!ctx)
    throw new Error(
      'useSuhufWorkspaceContext must be used inside SuhufProvider'
    );
  return ctx;
};
