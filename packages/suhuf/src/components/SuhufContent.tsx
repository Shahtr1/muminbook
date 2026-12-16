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
import { useLayoutEffect } from 'react';
import { MaximizedReadingControls } from './workspace/MaximizedReadingControls';
import { ReadingToolbarsToggle } from './workspace/ReadingToolbarsToggle';
import { WorkspaceLayoutToggle } from './workspace/WorkspaceLayoutToggle';
import { SuhufRecitationContext } from '../SuhufRecitationContext';

export const SuhufContent = ({
  renderHeader,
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
  } = useSuhufWorkspaceContext();
  const focused = focusMode !== null;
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
      compact={focusMode !== 'reader'}
      icon={SplitIcon}
      onToggle={toggleSplit}
    />
  );

  const headerControls = (
    <Flex width="100%" justify="space-between">
      <WorkspaceMenu
        suhuf={suhuf}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
      />

      <Flex gap={1} align="center" role="group" aria-label="Workspace layout">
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

        {splitControl}
      </Flex>
    </Flex>
  );

  return (
    <SuhufRecitationContext.Provider
      value={
        recitationPlayer
          ? { ...recitationPlayer, canNavigateToAyah, navigateToAyah }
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
        <WorkspaceLayout />
      </Flex>
    </SuhufRecitationContext.Provider>
  );
};
