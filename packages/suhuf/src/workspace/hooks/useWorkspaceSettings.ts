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
  legacyReadingFiles,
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
      const persistConfig = (next: SuhufConfig) =>
        positionsToSave.length
          ? savePositions(positionsToSave, next, waitForSave)
          : saveConfig(next, waitForSave);
      const migrated = legacyReadingFiles(current);
      const additions = Object.entries(migrated);
      const legacySidebar = current?.layout?.reading?.length;
      if (!additions.length && !legacySidebar) {
        return persistConfig(patch);
      }
      const readingFiles = { ...patch.readingFiles };
      for (const [key, fields] of additions) {
        readingFiles[key] = { ...fields, ...readingFiles[key] };
      }
      return persistConfig({
        ...patch,
        ...(legacySidebar && { layout: { ...patch.layout, reading: [] } }),
        readingFiles,
      });
    },
    [currentConfig, saveConfig, savePositions]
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
  const panels = getVisibleWorkspacePanels(config, suhuf.unavailableFileIds);
  const activePanel = panels.find(({ active }) => active);
  const readingFiles = { ...config?.readingFiles };
  for (const [key, migrated] of Object.entries(legacyReadingFiles(config))) {
    readingFiles[key] = { ...migrated, ...readingFiles[key] };
  }
  function updateReadingFile(
    source: string,
    edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings,
    area?: 'main' | 'connections'
  ) {
    const current = currentConfig();
    const key = readingFileKey(source, area);
    const settings = {
      ...legacyReadingFiles(current)[key],
      ...current?.readingFiles?.[key],
    };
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
