import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useReadingTextScale } from '../../../../hooks/useReadingTextScale';
import { useQuranRecitation } from '../../../../recitation/hooks/useQuranRecitation';
import type { SuhufPanel } from '../../../../types';
import { useSuhufWorkspaceContext } from '../../../../workspace/hooks/useSuhufWorkspaceContext';
import { readingFileKey } from '../../../../workspace/workspaceTabs';
import { useBookHighlights } from '../../hooks/useBookHighlights';
import { useBookPaneBookmarks } from './useBookPaneBookmarks';
import { useBookPaneTools } from './useBookPaneTools';

export function useBookPaneState(
  panel: SuhufPanel,
  source: string,
  selectingDestination: boolean
) {
  const {
    readingFiles,
    readerJump,
    clearReaderJump,
    connectionSelection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
  } = useSuhufWorkspaceContext();
  const readingSettings = readingFiles[readingFileKey(source)];
  const { textScale, onTextScaleChange } = useReadingTextScale(source);
  const [passageStore] = useState(createReadingPassageStore);
  const currentPassage = useSyncExternalStore(
    passageStore.subscribe,
    passageStore.getPassage
  );
  const bookmarks = useBookPaneBookmarks(
    source,
    currentPassage,
    !selectingDestination,
    panel.active
  );
  const { activeTool, chooseTool } = useBookPaneTools(
    source,
    panel.active && !selectingDestination,
    setConnectionPopoverOpen
  );
  const bookRoot = useRef<HTMLDivElement>(null);
  const bookMarkers = useBookHighlights(
    selectingDestination ? undefined : source,
    bookRoot,
    {
      draft:
        connectionPopoverOpen &&
        connectionSelection?.intent === 'comment' &&
        connectionSelection.source === panel.source &&
        connectionSelection.direction === panel.direction
          ? connectionSelection
          : undefined,
    }
  );
  const recitation = useQuranRecitation(
    selectingDestination ? null : panel.activeTabId,
    panel.source,
    panel.active,
    passageStore
  );
  const [jumpRevision, setJumpRevision] = useState(0);
  const pendingJump =
    readerJump?.direction === panel.direction &&
    readerJump.tabId === panel.activeTabId &&
    readerJump.revision > jumpRevision
      ? readerJump
      : undefined;
  useLayoutEffect(() => {
    if (!pendingJump) return;
    setJumpRevision(pendingJump.revision);
    clearReaderJump(pendingJump.revision);
  }, [clearReaderJump, pendingJump]);

  return {
    ...bookmarks,
    activeTool,
    bookMarkers,
    bookRoot,
    chooseTool,
    currentPassage,
    jumpRevision,
    onTextScaleChange,
    passageStore,
    pendingJump,
    readingSettings,
    recitation,
    textScale,
  };
}
