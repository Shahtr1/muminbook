import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { useReadingTextScale } from '../../../../hooks/useReadingTextScale';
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
    suhuf,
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
    suhuf._id,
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
  const [bookRoot, setBookRoot] = useState<HTMLDivElement | null>(null);
  const bookMarkers = useBookHighlights(
    suhuf._id,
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
    setBookRoot,
    chooseTool,
    currentPassage,
    jumpRevision,
    onTextScaleChange,
    passageStore,
    pendingJump,
    readingSettings,
    textScale,
  };
}
