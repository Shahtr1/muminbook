import { Flex, useBreakpointValue } from '@chakra-ui/react';
import { WorkspaceMenu } from './workspace/WorkspaceMenu';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarBottomSVG } from '@muminbook/web/ui/icons/sidebar/SidebarBottomSVG';
import { SplitVerticalSVG } from '@muminbook/web/ui/icons/sidebar/SplitVerticalSVG';
import { SplitHorizontalSVG } from '@muminbook/web/ui/icons/sidebar/SplitHorizontalSVG';
import type { SuhufPresentation } from '../types';
import { WorkspaceLayout } from './workspace/WorkspaceLayout';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import { suhufScrollbarStyles } from './scrollbar/SuhufScrollbar';
import { useLayoutEffect, useState } from 'react';
import { MaximizedReadingControls } from './workspace/MaximizedReadingControls';
import { ReadingToolbarsToggle } from './workspace/ReadingToolbarsToggle';
import { WorkspaceLayoutToggle } from './workspace/WorkspaceLayoutToggle';
import {
  createAyahSelectionStore,
  SuhufRecitationContext,
} from '../SuhufRecitationContext';
import { useQuranReadingPreferences } from '../hooks/useQuranReadingPreferences';
import { QuranReadingSettings } from './workspace/QuranReadingSettings';
import { WorkspaceAction } from './workspace/WorkspaceAction';
import { workspaceWindowHeaderAction } from './workspace/workspaceAppearance';
import { LuMaximize } from 'react-icons/lu';
import { PassageConnectionsPopover } from './workspace/PassageConnectionsPopover';
import { hasRecitableQuranTab } from '../recitationSource';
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
    focusMode,
    setFocusMode,
    onQuranReciterChanged,
  } = useSuhufWorkspaceContext();
  const { colors, save, recordingSetId, loading } =
    useQuranReadingPreferences();
  const focused = focusMode !== null;
  const [selectionStore] = useState(createAyahSelectionStore);
  const [historyOpen, setHistoryOpen] = useState(false);
  useLayoutEffect(() => {
    if (!focused) return;
    onFocusModeChange?.(true);
    return () => onFocusModeChange?.(false);
  }, [focused, onFocusModeChange]);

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
      inWindowHeader={focusMode !== 'reader'}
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
        <WorkspaceAction
          label="Maximize reading area"
          icon={LuMaximize}
          windowHeaderControl
          css={workspaceWindowHeaderAction}
          onClick={() => setFocusMode('reader')}
        />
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
        {focusMode === 'reader' ? (
          <MaximizedReadingControls
            title={suhuf.title}
            playback={
              hasRecitableQuranTab(panels)
                ? recitationPlayer?.transport
                : undefined
            }
            splitControl={splitControl}
            toolbarsControl={
              hasReadingPane && (
                <ReadingToolbarsToggle
                  visible={showReadingToolbars}
                  onToggle={toggleReadingToolbars}
                />
              )
            }
            onRestore={() => setFocusMode(null)}
          />
        ) : focusMode === 'bottom' ? null : renderHeader ? (
          renderHeader(headerControls)
        ) : (
          <Flex flexShrink={0}>{headerControls}</Flex>
        )}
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
