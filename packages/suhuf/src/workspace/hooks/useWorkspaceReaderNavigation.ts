import {
  isHadithCollection,
  quranAyahUuid,
  suhufFileTabLimitMessage,
} from '@muminbook/core';
import { runAfterInterruption } from '@muminbook/web/navigation/interruptionGuard';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useCallback, useRef, useState } from 'react';
import type { SuhufConfig, SuhufPanel, SuhufPosition } from '../../types';
import { positionKey, sourcePositionIdentity } from '../workspacePositionKey';
import {
  bookTabId,
  focusPane,
  getWorkspacePanels,
  openWorkspaceTab,
  selectPaneTab,
} from '../workspaceTabs';
import type { ReaderJump, WorkspaceData } from '../workspaceTypes';
import type { useWorkspaceSettings } from './useWorkspaceSettings';

export function useWorkspaceReaderNavigation(
  { suhuf, surahs }: Pick<WorkspaceData, 'suhuf' | 'surahs'>,
  {
    currentConfig,
    updateConfig,
    recordPosition,
  }: Pick<
    ReturnType<typeof useWorkspaceSettings>,
    'currentConfig' | 'updateConfig' | 'recordPosition'
  >
) {
  const toast = useXToast();
  const [readerJump, setReaderJump] = useState<ReaderJump>();
  const jumpSequence = useRef(0);
  const clearReaderJump = useCallback((revision: number) => {
    setReaderJump((current) =>
      current?.revision === revision ? undefined : current
    );
  }, []);
  const navigateToBookPassage = useCallback(
    (
      source: string,
      position: SuhufPosition,
      annotation?: ReaderJump['annotation']
    ) => {
      const uuid = position.uuid;
      if (
        !uuid ||
        (!isQuranReadingSource(source) && !isHadithCollection(source))
      )
        return;
      runAfterInterruption(() => {
        const current = currentConfig();
        const panels = getWorkspacePanels(current);
        const findTab = (panel: SuhufPanel | undefined) =>
          panel?.tabs?.find(
            (tab) => tab.fileType === 'reading' && tab.source === source
          );
        const existing =
          findTab(panels.find((panel) => panel.active)) ??
          panels.map(findTab).find(Boolean);
        const tabId = existing?.id ?? bookTabId(source);
        const destination = openWorkspaceTab(
          current,
          { id: tabId, fileType: 'reading', source },
          {
            unavailableFileIds: suhuf.unavailableFileIds,
          }
        );
        if (!destination) {
          toast.error({ message: suhufFileTabLimitMessage });
          return;
        }
        const { direction, patch } = destination;
        const panel = getWorkspacePanels(
          patch ? { ...current, ...patch } : current
        ).find((panel) => panel.direction === direction);
        if (!panel) return;
        recordPosition(
          positionKey(sourcePositionIdentity(panel)),
          position,
          isHadithCollection(source)
        );
        if (patch) updateConfig(patch);
        setReaderJump({
          direction,
          tabId,
          uuid,
          position,
          annotation,
          revision: ++jumpSequence.current,
        });
      });
    },
    [
      currentConfig,
      recordPosition,
      suhuf.unavailableFileIds,
      toast,
      updateConfig,
    ]
  );

  const resolveAyahTarget = useCallback(
    (origin: string, surahNumber: number, ayah: number) => {
      const prefix = `${suhuf._id}:`;
      if (!origin.startsWith(prefix)) return;
      const tabId = origin.slice(prefix.length);
      const panels = getWorkspacePanels(currentConfig());
      const panel = panels.find(({ tabs }) =>
        tabs?.some(
          (tab) =>
            tab.id === tabId &&
            tab.fileType === 'reading' &&
            isQuranReadingSource(tab.source)
        )
      );
      const uuid = quranAyahUuid(surahs, surahNumber, ayah);
      if (!panel || !uuid) return;
      return { direction: panel.direction, panel, panels, tabId, uuid };
    },
    [currentConfig, suhuf._id, surahs]
  );

  const navigateToAyah = useCallback(
    (origin: string, surahNumber: number, ayah: number) => {
      const target = resolveAyahTarget(origin, surahNumber, ayah);
      if (!target) return;
      const panels = focusPane(
        target.panels.map((panel) =>
          panel.direction === target.direction
            ? selectPaneTab(panel, target.tabId)
            : panel
        ),
        target.direction
      );
      const current = currentConfig();
      const patch: SuhufConfig = {
        ...(target.direction === 'right' && !current?.layout?.isSplit
          ? { layout: { isSplit: true } }
          : {}),
        panels,
      };
      const selectedPanel = getWorkspacePanels({
        ...current,
        ...patch,
        layout: { ...current?.layout, ...patch.layout },
      }).find(({ direction }) => direction === target.direction)!;
      if (
        target.panel.activeTabId !== target.tabId ||
        !target.panel.active ||
        (target.direction === 'right' && !current?.layout?.isSplit)
      )
        updateConfig(patch);
      const positionKeyForTarget = positionKey(
        sourcePositionIdentity(selectedPanel)
      );
      recordPosition(positionKeyForTarget, {
        id: `ayah-${target.uuid}`,
        uuid: target.uuid,
        offset: 0,
      });
      const renderedAyah =
        target.panel.activeTabId === target.tabId
          ? document.querySelector<HTMLElement>(
              `[data-suhuf-pane="${target.direction}"] [data-reading-passage-uuid="${target.uuid}"]`
            )
          : null;
      if (renderedAyah) {
        renderedAyah.scrollIntoView({ block: 'start', inline: 'nearest' });
        return;
      }
      setReaderJump({
        direction: target.direction,
        tabId: target.tabId,
        uuid: target.uuid,
        revision: ++jumpSequence.current,
      });
    },
    [currentConfig, recordPosition, resolveAyahTarget, updateConfig]
  );

  const canNavigateToAyah = useCallback(
    (origin: string, surahNumber: number, ayah: number) =>
      Boolean(resolveAyahTarget(origin, surahNumber, ayah)),
    [resolveAyahTarget]
  );
  return {
    readerJump,
    canNavigateToAyah,
    navigateToAyah,
    navigateToBookPassage,
    clearReaderJump,
  };
}
