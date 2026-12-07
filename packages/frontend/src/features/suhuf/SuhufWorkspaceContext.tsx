import type { Juz, QuranDivision, Surah } from '@/features/reading/types';
import type { QuranStructure } from '@muminbook/shared';
import type { Suhuf, SuhufLayout, SuhufPanel } from '@/features/suhuf/types';
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { useUpdateSuhufConfig } from '@/features/suhuf/hooks/useUpdateSuhufConfig';
import { useOpenFile } from '@/features/suhuf/hooks/useOpenFile';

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
  toggleSplit: () => void;
  toggleLeftSidebar: () => void;
  toggleBottomPanel: () => void;
  openFile: ReturnType<typeof useOpenFile>;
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

  const layout = suhuf?.config?.layout || {};
  const panels = suhuf?.config?.panels || [];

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
