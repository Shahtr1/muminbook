import type { ReactNode } from 'react';
import { Button, Flex } from '@chakra-ui/react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { isAndroidApp, isNativeApp } from '../platform/platform';
import { useOnline } from '../platform/useOnline';
import { AndroidOfflineHome } from '../platform/android/AndroidOfflineHome';
import { AndroidQuickActions } from '../platform/android/AndroidQuickActions';
import {
  androidSadaDownloadsPath,
  sadaRoute,
} from '../window-apps/sada/sadaPaths';
import { BackendWaitMessage } from '../shell/BackendWaitMessage';
import { BackendStartupError } from '@/lib/api/backendConnection';

export function RequireSession({ children }: { children: ReactNode }) {
  const { user, isLoading, isError, isPaused, error, refetch, isFetching } =
    useAuth();
  const { pathname, search, hash } = useLocation();
  const online = useOnline();
  const loginRedirect = (
    <Navigate
      to="/login"
      replace
      state={
        isAndroidApp ? undefined : { redirectUrl: pathname + search + hash }
      }
    />
  );

  if (
    isAndroidApp &&
    pathname === sadaRoute &&
    (!online || (isError && !user) || (isPaused && !user))
  ) {
    return <Navigate to={androidSadaDownloadsPath} replace />;
  }
  if (isNativeApp && isError && error?.status === 401) return loginRedirect;
  if (isAndroidApp && (!online || (isError && !user) || (isPaused && !user))) {
    return (
      <AndroidOfflineHome
        online={online}
        pending={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }
  if (user && error instanceof BackendStartupError) return children;

  const sessionPaused = isPaused && !user;
  if (isLoading || (isNativeApp && (isError || sessionPaused))) {
    return (
      <Flex
        direction="column"
        align="center"
        justify="center"
        minH={isNativeApp ? '75dvh' : '100dvh'}
        gap={4}
        p={4}
      >
        {isLoading ? (
          <>
            <Loader height="96px" />
            <BackendWaitMessage />
          </>
        ) : (
          <SomethingWentWrong height="160px" />
        )}
        <Flex
          gap={3}
          align="stretch"
          justify="center"
          wrap="wrap"
          w={isAndroidApp ? 'full' : undefined}
          maxW={isAndroidApp ? '28rem' : undefined}
        >
          {isAndroidApp && <AndroidQuickActions />}
        </Flex>
        {isError && (
          <Button loading={isFetching} onClick={() => refetch()}>
            Try again
          </Button>
        )}
      </Flex>
    );
  }

  if (isError || sessionPaused) return <SomethingWentWrong height="100dvh" />;
  return user ? children : loginRedirect;
}
