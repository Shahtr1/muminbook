import { Tooltip } from '@muminbook/web/ui/tooltip';
import { chakra, Flex, useBreakpointValue, useToken } from '@chakra-ui/react';
import { WorkspaceMenu } from './workspace/WorkspaceMenu';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarBottomSVG } from '@muminbook/web/ui/icons/sidebar/SidebarBottomSVG';
import { SplitVerticalSVG } from '@muminbook/web/ui/icons/sidebar/SplitVerticalSVG';
import { SplitHorizontalSVG } from '@muminbook/web/ui/icons/sidebar/SplitHorizontalSVG';
import type { SuhufPresentation } from '../types';
import { WorkspaceLayout } from './workspace/WorkspaceLayout';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarStyles } from './scrollbar/SuhufScrollbar';
import { useLayoutEffect } from 'react';
import { MaximizedReadingControls } from './workspace/MaximizedReadingControls';
import { useWorkspaceActionStyles } from './workspace/hooks/useWorkspaceActionStyles';
import { ReadingToolbarsToggle } from './workspace/ReadingToolbarsToggle';

export const SuhufContent = ({
  renderHeader,
  workspaceHeight = '100%',
  onOpenNewSuhuf,
  onSuhufRenamed,
  onFocusModeChange,
}: SuhufPresentation) => {
  const { icon } = useSemanticColors();
  const actionStyles = useWorkspaceActionStyles();

  const {
    layout,
    panels,
    toggleSplit,
    toggleLeftSidebar,
    toggleBottomPanel,
    showReadingToolbars,
    toggleReadingToolbars,
    suhuf,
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

  const iconColorKey = icon.active;

  const [iconActiveColor] = useToken('colors', [iconColorKey]);
  const hasReadingPane = panels.some(
    (panel) =>
      panel.fileType === 'reading' &&
      (panel.direction === 'left' || layout.isSplit)
  );

  const splitControl = (
    <Tooltip
      content="Toggle split"
      variant="inverted"
      positioning={{ placement: 'bottom' }}
    >
      <chakra.button
        type="button"
        aria-label="Toggle split"
        aria-pressed={!!layout.isSplit}
        css={focusMode === 'reader' ? actionStyles : undefined}
        onClick={toggleSplit}
      >
        {isSmallScreen ? (
          <SplitVerticalSVG
            activeColor={iconActiveColor}
            active={layout.isSplit}
          />
        ) : (
          <SplitHorizontalSVG
            activeColor={iconActiveColor}
            active={layout.isSplit}
          />
        )}
      </chakra.button>
    </Tooltip>
  );

  const headerControls = (
    <Flex width="100%" justify="space-between">
      <WorkspaceMenu
        suhuf={suhuf}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
      />

      <Flex gap={1} align="center">
        <Tooltip
          content="Toggle sidebar"
          variant="inverted"
          positioning={{
            placement: 'bottom',
          }}
        >
          <chakra.button
            type="button"
            aria-label="Toggle sidebar"
            aria-pressed={!!layout.isLeftTabOpen}
            onClick={toggleLeftSidebar}
          >
            <SidebarLeftSVG
              activeColor={iconActiveColor}
              active={layout.isLeftTabOpen}
            />
          </chakra.button>
        </Tooltip>

        <Tooltip
          content="Toggle bottom panel"
          variant="inverted"
          positioning={{
            placement: 'bottom',
          }}
        >
          <chakra.button
            type="button"
            aria-label="Toggle bottom panel"
            aria-pressed={!!layout.isBottomTabOpen}
            onClick={toggleBottomPanel}
          >
            <SidebarBottomSVG
              activeColor={iconActiveColor}
              active={layout.isBottomTabOpen}
            />
          </chakra.button>
        </Tooltip>

        {splitControl}
      </Flex>
    </Flex>
  );

  return (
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
  );
};
