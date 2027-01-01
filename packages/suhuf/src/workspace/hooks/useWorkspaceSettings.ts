import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';
import { useWorkspaceConfig } from '../../hooks/useWorkspaceConfig';
import type {
  Suhuf,
  SuhufConfig,
  SuhufLayout,
  SuhufReadingFileSettings,
} from '../../types';
import {
  followWorkspaceSelection,
  getVisibleWorkspacePanels,
  positionsForTabsBeingLeft,
  readingFileKey,
} from '../workspaceTabs';

export function useWorkspaceSettings(suhuf: Suhuf) {
  const {
    saveConfig,
    savePositions,
    recordPosition,
    recordRecitationAyah,
    getPendingRecitationAyah,
    getLocalPosition,
  } = useWorkspaceConfig(suhuf._id);
  const queryClient = useQueryClient();
  const currentConfig = useCallback(
    () =>
      queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id])?.config ??
      suhuf.config,
    [queryClient, suhuf._id, suhuf.config]
  );
  const updateConfig = useCallback(
    (change: SuhufConfig, waitForSave = false) => {
      const current = currentConfig();
      const patch = followWorkspaceSelection(current, change);
      const positionsToSave = [
        ...positionsForTabsBeingLeft(current, patch),
        ...Object.keys(patch.positions ?? {}),
      ];
      return positionsToSave.length
        ? savePositions(positionsToSave, patch, waitForSave)
        : saveConfig(patch, waitForSave);
    },
    [currentConfig, saveConfig, savePositions]
  );
  const subscribeToConfig = useCallback(
    (onChange: () => void) =>
      queryClient.getQueryCache().subscribe(({ query }) => {
        if (
          query.queryKey.length === 2 &&
          query.queryKey[0] === 'suhuf' &&
          query.queryKey[1] === suhuf._id
        )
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
  const panels = getVisibleWorkspacePanels(config, suhuf.unavailableFileIds);
  const activePanel = panels.find(({ active }) => active);
  const readingFiles = config?.readingFiles ?? {};
  function updateReadingFile(
    source: string,
    edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings,
    area?: 'main' | 'connections'
  ) {
    const current = currentConfig();
    const key = readingFileKey(source, area);
    const settings = current?.readingFiles?.[key] ?? {};
    updateConfig({ readingFiles: { [key]: edit(settings) } });
  }
  const updateLayout = useCallback(
    (partial: SuhufLayout) => updateConfig({ layout: partial }),
    [updateConfig]
  );
  return {
    currentConfig,
    updateConfig,
    saveConfig,
    config,
    layout,
    panels,
    activePanel,
    readingFiles,
    updateReadingFile,
    updateLayout,
    recordPosition,
    recordRecitationAyah,
    getPendingRecitationAyah,
    getLocalPosition,
  };
}
