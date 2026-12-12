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
import { LuMinimize } from 'react-icons/lu';
import { WorkspaceAction } from './workspace/WorkspaceAction';

export const SuhufContent = ({
  renderHeader,
  workspaceHeight = '100%',
  onOpenNewSuhuf,
  onSuhufRenamed,
  onFocusModeChange,
}: SuhufPresentation) => {
  const { icon } = useSemanticColors();

  const {
    layout,
    toggleSplit,
    toggleLeftSidebar,
    toggleBottomPanel,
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
        <Flex
          gap={2}
          align="center"
          justify="flex-end"
          px={2}
          py={1}
          flexShrink={0}
        >
          {splitControl}
          <WorkspaceAction
            label="Restore workspace"
            icon={LuMinimize}
            onClick={() => setFocusMode(null)}
          />
        </Flex>
      ) : focusMode === 'bottom' ? null : renderHeader ? (
        renderHeader(headerControls)
      ) : (
        <Flex flexShrink={0}>{headerControls}</Flex>
      )}
      <WorkspaceLayout />
    </Flex>
  );
};
