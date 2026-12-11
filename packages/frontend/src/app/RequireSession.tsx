import type { ReactNode } from 'react';
import { Button, Flex } from '@chakra-ui/react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { PrayerShortcut } from '@/features/prayers/PrayerShortcut';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { isNativeApp } from './platform/platform';
import { BackendWaitMessage } from './BackendWaitMessage';
import { BackendStartupError } from '@/lib/api/backendConnection';

export function RequireSession({ children }: { children: ReactNode }) {
  const { user, isLoading, isError, isPaused, error, refetch, isFetching } =
    useAuth();
  const { pathname } = useLocation();
  const loginRedirect = (
    <Navigate to="/login" replace state={{ redirectUrl: pathname }} />
  );

  if (isNativeApp && isError && error?.status === 401) return loginRedirect;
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
        <PrayerShortcut />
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
