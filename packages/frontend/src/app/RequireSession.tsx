import type { ReactNode } from 'react';
import { Button, Flex } from '@chakra-ui/react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { PrayerShortcut } from '@/features/prayers/PrayerShortcut';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { isNativeApp } from './platform/platform';

export function RequireSession({ children }: { children: ReactNode }) {
  const { user, isLoading, isError, error, refetch, isFetching } = useAuth();
  const { pathname } = useLocation();
  const loginRedirect = (
    <Navigate to="/login" replace state={{ redirectUrl: pathname }} />
  );

  if (isNativeApp && isError && error?.status === 401) {
    return loginRedirect;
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
  return user ? children : loginRedirect;
}
