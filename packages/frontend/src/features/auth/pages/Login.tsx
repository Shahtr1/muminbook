import muminbookWordmark from '@/app/icons/logo-with-image.png?inline';
import {
  Button,
  Flex,
  Image,
  Input,
  Link as ChakraLink,
  Stack,
  Text,
  Field,
} from '@chakra-ui/react';
import { PasswordInput } from '@muminbook/web/ui/forms/PasswordInput';

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { XAlert } from '@muminbook/web/ui/XAlert';
import { XDivider } from '@muminbook/web/ui/XDivider';
import { login } from '@/features/auth/auth.service';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { isAndroidApp, isNativeApp } from '@/app/platform/platform';
import { AndroidQuickActions } from '@/app/platform/AndroidQuickActions';
import { AndroidOfflineHome } from '@/app/platform/AndroidOfflineHome';
import { useOnline } from '@/app/platform/useOnline';
import { BackendWaitMessage } from '@/app/BackendWaitMessage';
import { warmBackend } from '@/lib/api/backendConnection';
import { muminbookMotto } from '@/app/brand';

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { surface } = useSemanticColors();
  const online = useOnline();

  const redirectUrl = location.state?.redirectUrl || '/';

  useEffect(() => {
    void warmBackend();
  }, []);

  const {
    mutate: signIn,
    isPending,
    isError,
    error,
  } = useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      navigate(
        result?.accountStatus === 'deactivated'
          ? '/account/deactivated'
          : redirectUrl,
        {
          replace: true,
        }
      );
    },
  });

  const submit = () => {
    if (!isPending && email && password.length >= 6)
      signIn({ email, password });
  };

  if (isAndroidApp && !online)
    return <AndroidOfflineHome online={false} onRetry={() => {}} />;

  return (
    <>
      <DarkModeToggle position="absolute" inset="10px 20px auto auto" />
      <Flex
        minH="100dvh"
        maxW="x-max-width"
        align="center"
        justify={
          isAndroidApp ? 'center' : { base: 'center', md: 'space-between' }
        }
        flexDir={isAndroidApp ? 'column' : { base: 'column', md: 'row' }}
        mx="auto"
        px={isAndroidApp ? 4 : 20}
        py={isAndroidApp ? 12 : undefined}
        gap={isAndroidApp ? 4 : { base: 2, sm: 5, md: 20, lg: 40 }}
      >
        <Stack
          gap={2}
          alignItems={isAndroidApp ? 'center' : { base: 'center', md: 'unset' }}
        >
          <Image
            fit="fill"
            w={{ base: 150, md: 200 }}
            src={muminbookWordmark}
            alt="Muminbook Logo"
            onClick={() => navigate('/')}
            cursor="pointer"
          />
          <Text
            fontSize={{
              base: 'xs',
              sm: 'sm',
              md: 'lg',
            }}
            maxW={400}
            textAlign={
              isAndroidApp ? 'center' : { base: 'center', md: 'unset' }
            }
          >
            {muminbookMotto}
          </Text>
        </Stack>
        <Stack minW={isAndroidApp ? 0 : '280px'} maxW="280px" w="full" gap={3}>
          <Stack
            as="section"
            aria-label="Sign in"
            rounded="sm"
            bg={surface.elevated}
            boxShadow="md"
            p={3}
            gap={3}
          >
            <Stack gap={2}>
              {location.state?.deletionRequested && (
                <Text role="status">
                  Your account is closed and its data is being deleted.
                </Text>
              )}
              {location.state?.emailRecovered && (
                <Text role="status">
                  Your email is updated. Sign in with your new address.
                </Text>
              )}
              {location.state?.accountReactivated && (
                <Text role="status">
                  Your account is active again. Sign in to continue.
                </Text>
              )}
              {isError && (
                <XAlert
                  status="error"
                  message={
                    error?.status === 401
                      ? 'Invalid email or password'
                      : error?.status === 403 && error.message
                        ? error.message
                        : 'Could not sign in. Please try again.'
                  }
                ></XAlert>
              )}
              <Field.Root id="email">
                <Input
                  type="email"
                  autoFocus={!isNativeApp}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  size={{ base: 'sm', md: 'md' }}
                />
              </Field.Root>
              <Field.Root id="password">
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                  placeholder="Password"
                  size={{ base: 'sm', md: 'md' }}
                />
              </Field.Root>

              <Button
                disabled={!email || password.length < 6}
                loading={isPending}
                size={{ base: 'sm', md: 'md' }}
                onClick={submit}
              >
                Sign in
              </Button>
              {isPending && <BackendWaitMessage />}
            </Stack>

            <ChakraLink fontSize="xs" textAlign="center" asChild>
              <Link to="/password/forgot">Forgot password?</Link>
            </ChakraLink>
            <XDivider />
            <Button
              asChild
              variant="secondary"
              w="fit-content"
              mx="auto"
              size={{ base: 'sm', md: 'md' }}
            >
              <Link to="/register">Create new account</Link>
            </Button>
          </Stack>
          {isAndroidApp && <AndroidQuickActions />}
        </Stack>
      </Flex>
    </>
  );
};

export default Login;
