import useAuth from '../hooks/common/useAuth.js';
import { Button, Flex, useTheme } from '@chakra-ui/react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/layout/navbar/Navbar.jsx';
import { Loader } from '@/components/layout/Loader.jsx';
import { SomethingWentWrong } from '@/components/layout/SomethingWentWrong.jsx';
import { useQueryClient } from '@tanstack/react-query';
import { WindowNavbar } from '@/components/layout/navbar/WindowNavbar.jsx';
import { useWindowNavbar } from '@/context/WindowNavbarContext.jsx';
import { WinManager } from '@/components/layout/WinManager.jsx';
import { useEffect, useState } from 'react';
import { updateNavigationPath } from '@/utils/updateNavigationPath.js';
import { useSemanticColors } from '@/theme/hooks/useSemanticColors.js';
import { isNativeApp } from '@/features/mobile/platform.js';
import { PrayerShortcut } from '@/features/mobile/prayers/PrayerShortcut.jsx';

export const AppContainer = () => {
  const { surface } = useSemanticColors();
  const { user, isLoading, isError, error, refetch, isFetching } = useAuth();
  const queryClient = useQueryClient();
  const { navbarChildren } = useWindowNavbar();
  const theme = useTheme();
  const location = useLocation();
  const windowBgColor = surface.base;
  const isWindowRoute = location.pathname.startsWith('/suhuf/');

  const [winManagerVisible, setWinManagerVisible] = useState(false);
  const [handleWindowClose, setHandleWindowClose] = useState(null);
  const [handleWindowMinimize, setHandleWindowMinimize] = useState(null);

  useEffect(() => {
    updateNavigationPath(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    // Keep window mode in sync with route so we do not flicker while Suhuf data is loading.
    queryClient.setQueryData(['windowMode'], isWindowRoute);
  }, [isWindowRoute, queryClient]);

  const winManagerHeight = winManagerVisible
    ? parseInt(theme.space['win-manager-height'])
    : 0;

  if (isNativeApp && isError && error?.status === 401) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ redirectUrl: location.pathname }}
      />
    );
  }

  if (isNativeApp && (isError || isLoading)) {
    return (
      <Flex
        direction="column"
        align="center"
        justify="center"
        minH="75dvh"
        gap={4}
        p={4}
      >
        {isLoading ? (
          <Loader height="96px" />
        ) : (
          <SomethingWentWrong height="160px" />
        )}
        <PrayerShortcut />
        {isError && (
          <Button isLoading={isFetching} onClick={() => refetch()}>
            Try again
          </Button>
        )}
      </Flex>
    );
  }

  if (isError) return <SomethingWentWrong height="100dvh" />;
  if (isLoading) return <Loader height="100dvh" />;

  return user ? (
    <Flex
      direction="column"
      minH="100dvh"
      h="100dvh"
      overflow="hidden"
      backgroundColor={isWindowRoute ? windowBgColor : 'unset'}
    >
      <Flex
        direction="column"
        minH={`calc(100dvh - ${winManagerHeight}px)`}
        h={`calc(100dvh - ${winManagerHeight}px)`}
        overflow="auto"
        pt={isWindowRoute ? undefined : 'navbar-height'}
      >
        {isWindowRoute ? (
          <WindowNavbar
            onClose={(id) => {
              setHandleWindowClose(id);
              setTimeout(() => setHandleWindowClose(null), 100);
            }}
            onMinimize={(id) => {
              setHandleWindowMinimize(id);
              // Reset after short delay to allow re-minimize of same tab
              setTimeout(() => setHandleWindowMinimize(null), 100);
            }}
          >
            {navbarChildren}
          </WindowNavbar>
        ) : (
          <Navbar />
        )}
        <Flex flex="1">
          <Outlet />
        </Flex>
      </Flex>

      <WinManager
        onEmpty={(isEmpty) => setWinManagerVisible(!isEmpty)}
        closeWindowId={handleWindowClose}
        minimizeWindowId={handleWindowMinimize}
      />
    </Flex>
  ) : (
    <Navigate to="/login" replace state={{ redirectUrl: location.pathname }} />
  );
};
