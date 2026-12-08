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
import { InputGroup, InputRightElement } from '@/ui/forms/InputGroup';

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { DarkModeToggle } from '@/ui/DarkModeToggle';
import { XEyeIcon } from '@/ui/forms/XEyeIcon';
import { XAlert } from '@/ui/XAlert';
import { XDivider } from '@/ui/XDivider';
import { login } from '@/features/auth/auth.service';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { isNativeApp } from '@/app/platform/platform';
import { PrayerShortcut } from '@/features/prayers/PrayerShortcut';

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { surface } = useSemanticColors();

  const redirectUrl = location.state?.redirectUrl || '/';

  const {
    mutate: signIn,
    isPending,
    isError,
    error,
  } = useMutation({
    mutationFn: login,
    onSuccess: () => {
      navigate(redirectUrl, {
        replace: true,
      });
    },
  });

  const togglePassword = () => setShowPassword(!showPassword);

  return (
    <>
      <DarkModeToggle position="absolute" inset="10px 20px auto auto" />
      <Flex
        minH="100dvh"
        maxW="x-max-width"
        align="center"
        justify={{ base: 'center', md: 'space-between' }}
        flexDir={{ base: 'column', md: 'row' }}
        mx="auto"
        px={20}
        gap={{
          base: 2,
          sm: 5,
          md: 20,
          lg: 40,
        }}
      >
        <Stack gap={2} alignItems={{ base: 'center', md: 'unset' }}>
          <Image
            fit="fill"
            w={{ base: 150, md: 200 }}
            src="/images/logos/logo-with-image.png"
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
            textAlign={{ base: 'center', md: 'unset' }}
          >
            Muminbook helps you connect, learn and grow in faith.
          </Text>
        </Stack>
        <Stack
          rounded="sm"
          bg={surface.elevated}
          boxShadow="md"
          p={3}
          minW={280}
          maxW={280}
          gap={3}
        >
          <Stack gap={2}>
            {isError && (
              <XAlert
                status="error"
                message={
                  isNativeApp && (!error?.status || error.status >= 500)
                    ? 'Could not reach Muminbook. Check your connection and try again.'
                    : 'Invalid email or password'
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
              <InputGroup>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === 'Enter' && signIn({ email, password })
                  }
                  placeholder="Password"
                  size={{ base: 'sm', md: 'md' }}
                />
                {password && (
                  <InputRightElement
                    height="100%"
                    cursor="pointer"
                    onClick={togglePassword}
                  >
                    <XEyeIcon show={showPassword} />
                  </InputRightElement>
                )}
              </InputGroup>
            </Field.Root>

            <Button
              disabled={!email || password.length < 6}
              loading={isPending}
              size={{ base: 'sm', md: 'md' }}
              onClick={() =>
                signIn({
                  email,
                  password,
                })
              }
            >
              Sign in
            </Button>
          </Stack>

          <ChakraLink fontSize="xs" textAlign="center" asChild>
            <Link to="/password/forgot">Forgot password?</Link>
          </ChakraLink>
          <XDivider />
          <Button
            onClick={() => navigate('/register')}
            variant="secondary"
            w="fit-content"
            mx="auto"
            size={{ base: 'sm', md: 'md' }}
          >
            Create new account
          </Button>
          <PrayerShortcut />
        </Stack>
      </Flex>
    </>
  );
};

export default Login;
