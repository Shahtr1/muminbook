import spacings from '@/ui/theme/spacings';
import useAuth from '../features/auth/useAuth';
import { Button, Flex } from '@chakra-ui/react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '@/app/navigation/Navbar';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { useQueryClient } from '@tanstack/react-query';
import { WindowNavbar } from '@/app/navigation/WindowNavbar';
import { WinManager } from '@/features/suhuf/components/windows/WinManager';
import { useEffect, useState } from 'react';
import { updateNavigationPath } from '@/app/navigation/updateNavigationPath';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { isNativeApp } from '@/app/platform/platform';
import { PrayerShortcut } from '@/features/prayers/PrayerShortcut';

export const AppContainer = () => {
  const { surface } = useSemanticColors();
  const { user, isLoading, isError, error, refetch, isFetching } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const windowBgColor = surface.base;
  const isWindowRoute = location.pathname.startsWith('/suhuf/');

  const [winManagerVisible, setWinManagerVisible] = useState(false);
  const [windowHeaderSlot, setWindowHeaderSlot] =
    useState<HTMLDivElement | null>(null);
  const [handleWindowClose, setHandleWindowClose] = useState<string | null>(
    null
  );
  const [handleWindowMinimize, setHandleWindowMinimize] = useState<
    string | null
  >(null);

  useEffect(() => {
    updateNavigationPath(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    // Keep window mode in sync with route so we do not flicker while Suhuf data is loading.
    queryClient.setQueryData(['windowMode'], isWindowRoute);
  }, [isWindowRoute, queryClient]);

  const winManagerHeight = winManagerVisible
    ? parseInt(spacings.space['win-manager-height'])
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
          <Button loading={isFetching} onClick={() => refetch()}>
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
            contentRef={setWindowHeaderSlot}
            onClose={(id) => {
              setHandleWindowClose(id ?? null);
              setTimeout(() => setHandleWindowClose(null), 100);
            }}
            onMinimize={(id) => {
              setHandleWindowMinimize(id ?? null);
              // Reset after short delay to allow re-minimize of same tab
              setTimeout(() => setHandleWindowMinimize(null), 100);
            }}
          />
        ) : (
          <Navbar />
        )}
        <Flex flex="1">
          <Outlet context={windowHeaderSlot} />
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
