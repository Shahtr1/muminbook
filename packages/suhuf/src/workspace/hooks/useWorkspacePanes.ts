import { suhufFileTabLimitMessage } from '@muminbook/core';
import type { ResourceSummary } from '@muminbook/web/files/resources';
import { runAfterInterruption } from '@muminbook/web/navigation/interruptionGuard';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useState } from 'react';
import { useFileWorkspaceGuard } from '../../hooks/useFileWorkspaceGuard';
import { useOpenFile } from '../../hooks/useOpenFile';
import type {
  Direction,
  Suhuf,
  SuhufPanel,
  MaximizedWorkspaceArea,
} from '../../types';
import {
  findSavedPosition,
  legacyPanePositions,
  positionKey,
  sourcePositionIdentity,
} from '../workspacePositionKey';
import {
  closePaneTab,
  fileTabId,
  focusPane,
  followWorkspaceSelection,
  getVisibleWorkspacePanels,
  getWorkspacePanels,
  moveWorkspaceTab,
  openWorkspaceTab,
  selectPaneTab,
  sidebarForPanel,
} from '../workspaceTabs';
import type { WorkspaceContext } from '../workspaceTypes';
import type { useWorkspaceSettings } from './useWorkspaceSettings';

type WorkspaceMaximization =
  | { area: 'reader'; showToolbars: boolean }
  | { area: Exclude<MaximizedWorkspaceArea, 'reader'> };

export function useWorkspacePanes(
  suhuf: Suhuf,
  {
    currentConfig,
    updateConfig,
    updateLayout,
    updateReadingFile,
    panels,
    activePanel,
    config,
    saveConfig,
    recordPosition,
    getLocalPosition,
  }: ReturnType<typeof useWorkspaceSettings>,
  onOpenExistingSuhuf?: (id: string, fileId: string, name: string) => void
): Pick<
  WorkspaceContext,
  | 'toggleSplit'
  | 'toggleLeftSidebar'
  | 'toggleBottomPanel'
  | 'showReadingToolbars'
  | 'toggleReadingToolbars'
  | 'openFile'
  | 'fileTreeFolders'
  | 'setFileTreeFolderExpanded'
  | 'activePersonalFileId'
  | 'openPersonalFile'
  | 'renamePersonalFile'
  | 'focusPanel'
  | 'selectTab'
  | 'closeTab'
  | 'moveTab'
  | 'maximizedArea'
  | 'setMaximizedArea'
  | 'selectDivision'
  | 'selectDivisionFilter'
> {
  const toast = useXToast();
  const guardFileWorkspace = useFileWorkspaceGuard(
    suhuf._id,
    onOpenExistingSuhuf
  );
  const [maximization, setMaximization] = useState<WorkspaceMaximization>({
    area: null,
  });
  const openFile = useOpenFile(suhuf._id, updateConfig);
  function openPersonalFile(
    file: ResourceSummary,
    onLimit = () => toast.error({ message: suhufFileTabLimitMessage })
  ) {
    runAfterInterruption(() => {
      void guardFileWorkspace(file, () => openOwnedPersonalFile(file, onLimit));
    });
  }

  function openOwnedPersonalFile(file: ResourceSummary, onLimit: () => void) {
    const result = openWorkspaceTab(
      currentConfig(),
      {
        id: fileTabId(file._id),
        fileType: 'user',
        source: file._id,
        name: file.name,
      },
      {
        unavailableFileIds: suhuf.unavailableFileIds,
      }
    );
    if (!result) {
      onLimit();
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
    runAfterInterruption(() => {
      const current = getWorkspacePanels(currentConfig());
      const updated = current.map((panel) =>
        panel.direction === direction ? edit(panel) : panel
      );
      updateConfig({ panels: focusPane(updated, direction) });
    });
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
  return {
    toggleSplit: () => runAfterInterruption(toggleSplit),
    toggleLeftSidebar: () => {
      const current = currentConfig();
      const isLeftTabOpen = !current?.layout?.isLeftTabOpen;
      const leftTab = sidebarForPanel(
        getVisibleWorkspacePanels(current, suhuf.unavailableFileIds).find(
          ({ active }) => active
        )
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
    showReadingToolbars:
      maximization.area !== 'reader' || maximization.showToolbars,
    toggleReadingToolbars: () =>
      setMaximization((current) =>
        current.area === 'reader'
          ? { ...current, showToolbars: !current.showToolbars }
          : current
      ),
    openFile: (source) => runAfterInterruption(() => openFile(source)),
    fileTreeFolders: config?.fileTreeFolders,
    setFileTreeFolderExpanded: (id, expanded) => {
      if (currentConfig()?.fileTreeFolders?.[id] !== expanded) {
        saveConfig({ fileTreeFolders: { [id]: expanded } });
      }
    },
    activePersonalFileId:
      activePanel?.fileType === 'user' ? activePanel.source : undefined,
    openPersonalFile,
    renamePersonalFile: (id, name) => {
      const tabId = fileTabId(id);
      const current = getWorkspacePanels(currentConfig());
      if (current.some(({ tabs }) => tabs?.some((tab) => tab.id === tabId))) {
        updateConfig({
          panels: current.map((panel) => ({
            ...panel,
            tabs: panel.tabs?.map((tab) =>
              tab.id === tabId ? { ...tab, name } : tab
            ),
          })),
        });
      }
    },
    focusPanel,
    selectTab: (direction, id) => {
      editPanel(direction, (panel) => selectPaneTab(panel, id));
    },
    closeTab: (direction, id) => {
      editPanel(direction, (panel) => closePaneTab(panel, id));
    },
    moveTab: (direction) => {
      runAfterInterruption(() => {
        const config = currentConfig();
        const source = panels.find((panel) => panel.direction === direction)!;
        if (!source.activeTabId) return;
        const fullPanels = getWorkspacePanels(config).map((panel) =>
          panel.direction === direction
            ? selectPaneTab(panel, source.activeTabId ?? null)
            : panel
        );
        const move = moveWorkspaceTab(
          { ...config, panels: fullPanels },
          direction
        );
        if (!move) {
          toast.error({
            message: 'Close a tab in the other pane before moving this one.',
          });
          return;
        }
        const identity = sourcePositionIdentity(source);
        const key = positionKey(identity);
        const position = findSavedPosition(
          config?.positions,
          identity,
          legacyPanePositions(direction, identity)
        );
        if (position && !getLocalPosition(key) && !config?.positions?.[key])
          recordPosition(key, position);
        updateConfig(move.patch);
      });
    },
    maximizedArea: maximization.area,
    setMaximizedArea: (area) =>
      setMaximization((current) => {
        if (current.area === area) return current;
        return area === 'reader' ? { area, showToolbars: false } : { area };
      }),
    selectDivision: (direction, division) => {
      const source = getVisibleWorkspacePanels(
        currentConfig(),
        suhuf.unavailableFileIds
      ).find((panel) => panel.direction === direction)?.source;
      if (source)
        updateReadingFile(source, () => ({
          division,
          divisionFilter: division.divisionType,
        }));
    },
    selectDivisionFilter: (direction, divisionFilter) => {
      const source = getVisibleWorkspacePanels(
        currentConfig(),
        suhuf.unavailableFileIds
      ).find((panel) => panel.direction === direction)?.source;
      if (source) updateReadingFile(source, () => ({ divisionFilter }));
    },
  };
}
