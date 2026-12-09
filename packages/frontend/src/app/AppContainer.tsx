import spacings from '@/ui/theme/spacings';
import { Flex } from '@chakra-ui/react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '@/app/navigation/Navbar';
import { useQueryClient } from '@tanstack/react-query';
import { WindowNavbar } from '@/app/navigation/WindowNavbar';
import { WindowManager } from './windows/WindowManager';
import { useWindowNavigation } from './windows/hooks/useWindowNavigation';
import type { WindowApp } from './windows/types';
import { useEffect, useState } from 'react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const AppContainer = ({
  windowApps,
}: {
  windowApps: Partial<Record<string, WindowApp>>;
}) => {
  const { surface } = useSemanticColors();
  const queryClient = useQueryClient();
  const {
    tabs,
    activeWindowId,
    isWindowRoute,
    openWindow,
    minimizeWindow,
    closeWindow,
    closeActiveWindow,
  } = useWindowNavigation(windowApps);
  const [windowHeaderSlot, setWindowHeaderSlot] =
    useState<HTMLDivElement | null>(null);

  const bottomBarHeight = tabs.length
    ? spacings.sizes['win-manager-height']
    : '0px';

  useEffect(() => {
    queryClient.setQueryData(['windowMode'], isWindowRoute);
  }, [isWindowRoute, queryClient]);

  return (
    <Flex
      direction="column"
      minH="100dvh"
      h="100dvh"
      overflow="hidden"
      css={{ '--app-bottom-bar-height': bottomBarHeight }}
      backgroundColor={isWindowRoute ? surface.base : 'unset'}
    >
      <Flex
        direction="column"
        minH="calc(100dvh - var(--app-bottom-bar-height))"
        h="calc(100dvh - var(--app-bottom-bar-height))"
        overflow="auto"
        pt={isWindowRoute ? undefined : 'navbar-height'}
      >
        {isWindowRoute ? (
          <WindowNavbar
            contentRef={setWindowHeaderSlot}
            onClose={closeActiveWindow}
            onMinimize={minimizeWindow}
          />
        ) : (
          <Navbar />
        )}
        <Flex flex="1">
          <Outlet context={windowHeaderSlot} />
        </Flex>
      </Flex>

      <WindowManager
        tabs={tabs}
        activeWindowId={activeWindowId}
        onOpen={openWindow}
        onClose={closeWindow}
      />
    </Flex>
  );
};
