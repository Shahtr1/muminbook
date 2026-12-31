import { Flex, useBreakpointValue } from '@chakra-ui/react';
import { WorkspaceMenu } from './workspace/WorkspaceMenu';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarBottomSVG } from '@muminbook/web/ui/icons/sidebar/SidebarBottomSVG';
import { SplitVerticalSVG } from '@muminbook/web/ui/icons/sidebar/SplitVerticalSVG';
import { SplitHorizontalSVG } from '@muminbook/web/ui/icons/sidebar/SplitHorizontalSVG';
import type { SuhufPresentation } from '../types';
import { WorkspaceLayout } from './workspace/WorkspaceLayout';
import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';
import { suhufScrollbarStyles } from './scrollbar/SuhufScrollbar';
import { useLayoutEffect, useState } from 'react';
import {
  MaximizeReadingAction,
  MaximizedReadingControls,
} from './workspace/MaximizedReadingControls';
import { ReadingToolbarsToggle } from './workspace/ReadingToolbarsToggle';
import { WorkspaceLayoutToggle } from './workspace/WorkspaceLayoutToggle';
import {
  createAyahSelectionStore,
  SuhufRecitationContext,
} from '../recitation/SuhufRecitationContext';
import { useQuranReadingPreferences } from '../hooks/useQuranReadingPreferences';
import { QuranReadingSettings } from './workspace/QuranReadingSettings';
import { PassageConnectionsPopover } from './workspace/PassageConnectionsPopover';
import { hasRecitableQuranTab } from '../recitation/recitationSource';
import { SourceLinkInterruptionGuard } from './workspace/SourceLinkInterruptionGuard';
import { SidebarRightIcon } from './icons/SidebarRightIcon';

const headerGap = { base: 'var(--window-header-control-gap, 4px)', md: 1 };

export const SuhufContent = ({
  renderHeader,
  renderTabBarActions,
  workspaceHeight = '100%',
  onOpenNewSuhuf,
  onSuhufRenamed,
  onFocusModeChange,
  recitationPlayer,
}: SuhufPresentation) => {
  const {
    layout,
    panels,
    toggleSplit,
    toggleLeftSidebar,
    toggleBottomPanel,
    showReadingToolbars,
    toggleReadingToolbars,
    suhuf,
    canNavigateToAyah,
    navigateToAyah,
    maximizedArea,
    setMaximizedArea,
    onQuranReciterChanged,
  } = useSuhufWorkspaceContext();

  const { colors, save, recordingSetId, loading } =
    useQuranReadingPreferences();

  const hasMaximizedArea = maximizedArea !== null;
  const isReaderMaximized = maximizedArea === 'reader';

  const [selectionStore] = useState(createAyahSelectionStore);
  const [historyOpen, setHistoryOpen] = useState(false);

  useLayoutEffect(() => {
    if (!hasMaximizedArea) return;
    onFocusModeChange?.(true);
    return () => onFocusModeChange?.(false);
  }, [hasMaximizedArea, onFocusModeChange]);

  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });

  const hasReadingPane = panels.some(
    (panel) =>
      panel.fileType === 'reading' &&
      (panel.direction === 'left' || layout.isSplit)
  );

  const SplitIcon = isSmallScreen ? SplitVerticalSVG : SplitHorizontalSVG;

  const splitControl = (
    <WorkspaceLayoutToggle
      label="Toggle split"
      pressed={layout.isSplit}
      inWindowHeader={!isReaderMaximized}
      icon={SplitIcon}
      onToggle={toggleSplit}
    />
  );

  const headerControls = (
    <Flex
      width="100%"
      justify="space-between"
      gap={{ base: headerGap.base, md: 0 }}
    >
      <WorkspaceMenu
        suhuf={suhuf}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
      />
      <Flex gap={headerGap} align="center">
        <QuranReadingSettings
          colors={colors}
          recordingSetId={recordingSetId}
          loading={loading}
          onSave={async (patch) => {
            const result = await save.mutateAsync(patch);
            if (patch.recordingSetId && patch.recordingSetId !== recordingSetId)
              onQuranReciterChanged?.(patch.recordingSetId);
            return result;
          }}
        />
        <MaximizeReadingAction onClick={() => setMaximizedArea('reader')} />
        <Flex
          gap={headerGap}
          align="center"
          role="group"
          aria-label="Workspace layout"
        >
          {splitControl}
          <WorkspaceLayoutToggle
            label="Toggle sidebar"
            pressed={layout.isLeftTabOpen}
            icon={SidebarLeftSVG}
            onToggle={toggleLeftSidebar}
          />
          <WorkspaceLayoutToggle
            label="Toggle bottom panel"
            pressed={layout.isBottomTabOpen}
            icon={SidebarBottomSVG}
            onToggle={toggleBottomPanel}
          />
          <WorkspaceLayoutToggle
            label="Toggle history sidebar"
            pressed={historyOpen}
            icon={SidebarRightIcon}
            onToggle={() => setHistoryOpen((open) => !open)}
          />
        </Flex>
      </Flex>
    </Flex>
  );

  function renderWorkspaceHeader() {
    if (isReaderMaximized) {
      const playback = hasRecitableQuranTab(panels)
        ? recitationPlayer?.transport
        : undefined;

      return (
        <MaximizedReadingControls
          title={suhuf.title}
          playback={playback}
          splitControl={splitControl}
          toolbarsControl={
            hasReadingPane && (
              <ReadingToolbarsToggle
                visible={showReadingToolbars}
                onToggle={toggleReadingToolbars}
              />
            )
          }
          onRestore={() => setMaximizedArea(null)}
        />
      );
    }

    if (maximizedArea === 'bottom-panel') {
      return null;
    }

    if (renderHeader) {
      return renderHeader(headerControls);
    }

    return <Flex flexShrink={0}>{headerControls}</Flex>;
  }

  return (
    <SuhufRecitationContext.Provider
      value={
        recitationPlayer
          ? {
              ...recitationPlayer,
              selectionStore,
              canNavigateToAyah,
              navigateToAyah,
            }
          : undefined
      }
    >
      <Flex
        h={workspaceHeight}
        w="100%"
        direction="column"
        overflow="hidden"
        css={suhufScrollbarStyles}
      >
        {renderWorkspaceHeader()}
        <WorkspaceLayout
          divisionColors={colors}
          renderTabBarActions={renderTabBarActions}
          historyOpen={historyOpen}
          onCloseHistory={() => setHistoryOpen(false)}
        />
        <PassageConnectionsPopover />
        <SourceLinkInterruptionGuard />
      </Flex>
    </SuhufRecitationContext.Provider>
  );
};
