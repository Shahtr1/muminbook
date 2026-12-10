import { Tooltip } from '@/components/ui/tooltip';
import { chakra, Flex, useBreakpointValue, useToken } from '@chakra-ui/react';
import { WorkspaceMenu } from '@/features/suhuf/components/workspace/WorkspaceMenu';
import { SidebarLeftSVG } from '@/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarBottomSVG } from '@/ui/icons/sidebar/SidebarBottomSVG';
import { SplitVerticalSVG } from '@/ui/icons/sidebar/SplitVerticalSVG';
import { SplitHorizontalSVG } from '@/ui/icons/sidebar/SplitHorizontalSVG';
import type { Reading } from '@/features/reading/types';
import type { SuhufPresentation } from '@/features/suhuf/types';
import { WorkspaceLayout } from '@/features/suhuf/components/workspace/WorkspaceLayout';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarStyles } from './scrollbar/SuhufScrollbar';

export const SuhufContent = ({
  readings,
  renderHeader,
  workspaceHeight = '100%',
  onOpenNewSuhuf,
  onSuhufRenamed,
}: SuhufPresentation & { readings: Reading[] }) => {
  const { icon } = useSemanticColors();

  const { layout, toggleSplit, toggleLeftSidebar, toggleBottomPanel, suhuf } =
    useSuhufWorkspaceContext();

  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });

  const iconColorKey = icon.active;

  const [iconActiveColor] = useToken('colors', [iconColorKey]);

  const headerControls = (
    <Flex width="100%" justify="space-between">
      <WorkspaceMenu
        suhuf={suhuf}
        onOpenNewSuhuf={onOpenNewSuhuf}
        onSuhufRenamed={onSuhufRenamed}
      />

      <Flex gap={1} align="center">
        <Tooltip
          content="Toggle left tab"
          variant="inverted"
          positioning={{
            placement: 'bottom',
          }}
        >
          <chakra.button
            type="button"
            aria-label="Toggle left tab"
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
          content="Toggle bottom tab"
          variant="inverted"
          positioning={{
            placement: 'bottom',
          }}
        >
          <chakra.button
            type="button"
            aria-label="Toggle bottom tab"
            aria-pressed={!!layout.isBottomTabOpen}
            onClick={toggleBottomPanel}
          >
            <SidebarBottomSVG
              activeColor={iconActiveColor}
              active={layout.isBottomTabOpen}
            />
          </chakra.button>
        </Tooltip>

        <Tooltip
          content="Toggle split"
          variant="inverted"
          positioning={{
            placement: 'bottom',
          }}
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
      {renderHeader ? (
        renderHeader(headerControls)
      ) : (
        <Flex flexShrink={0}>{headerControls}</Flex>
      )}
      <WorkspaceLayout readings={readings} />
    </Flex>
  );
};
