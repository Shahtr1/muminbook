import spacings from '@/ui/theme/spacings';
import { useWindowNavbar } from '@/features/suhuf/components/windows/WindowNavbarContext';

import { Tooltip } from '@/components/ui/tooltip';
import { Flex, useBreakpointValue, useToken } from '@chakra-ui/react';
import { WorkspaceMenu } from '@/features/suhuf/components/workspace/WorkspaceMenu';
import { SidebarLeftSVG } from '@/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarBottomSVG } from '@/ui/icons/sidebar/SidebarBottomSVG';
import { SplitVerticalSVG } from '@/ui/icons/sidebar/SplitVerticalSVG';
import { SplitHorizontalSVG } from '@/ui/icons/sidebar/SplitHorizontalSVG';
import { useEffect, useMemo } from 'react';
import { WorkspaceLayout } from '@/features/suhuf/components/workspace/WorkspaceLayout';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const SuhufContent = ({ readings }) => {
  const { setNavbarChildren } = useWindowNavbar();

  const { icon } = useSemanticColors();

  const { layout, toggleSplit, toggleLeftSidebar, toggleBottomPanel, suhuf } =
    useSuhufWorkspaceContext();

  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });

  const iconColorKey = icon.active;

  const [iconActiveColor] = useToken('colors', [iconColorKey]);

  const winNavbarHeight = '30px';

  const navbarContent = useMemo(
    () => (
      <Flex width="100%" justify="space-between">
        <WorkspaceMenu suhuf={suhuf} />

        <Flex gap={1} align="center">
          <Tooltip
            content="Toggle left tab"
            variant="inverted"
            positioning={{
              placement: 'bottom',
            }}
          >
            <div onClick={toggleLeftSidebar}>
              <SidebarLeftSVG
                activeColor={iconActiveColor}
                active={layout.isLeftTabOpen}
              />
            </div>
          </Tooltip>

          <Tooltip
            content="Toggle bottom tab"
            variant="inverted"
            positioning={{
              placement: 'bottom',
            }}
          >
            <div onClick={toggleBottomPanel}>
              <SidebarBottomSVG
                activeColor={iconActiveColor}
                active={layout.isBottomTabOpen}
              />
            </div>
          </Tooltip>

          <Tooltip
            content="Toggle split"
            variant="inverted"
            positioning={{
              placement: 'bottom',
            }}
          >
            <div onClick={toggleSplit}>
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
            </div>
          </Tooltip>
        </Flex>
      </Flex>
    ),
    [
      suhuf,
      layout.isLeftTabOpen,
      layout.isBottomTabOpen,
      layout.isSplit,
      isSmallScreen,
      iconActiveColor,
    ]
  );

  useEffect(() => {
    setNavbarChildren(navbarContent);

    return () => {
      setNavbarChildren(null);
    };
  }, [navbarContent, setNavbarChildren]);

  return (
    <Flex
      h={`calc(100dvh - ${spacings.sizes['win-manager-height']} - ${winNavbarHeight})`}
      w="100%"
      overflow="hidden"
    >
      <WorkspaceLayout readings={readings} />
    </Flex>
  );
};
