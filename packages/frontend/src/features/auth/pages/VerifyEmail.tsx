import {
  Alert,
  Button,
  Flex,
  Image,
  Link as ChakraLink,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { verifyEmail } from '@/features/auth/auth.service';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { BackendWaitMessage } from '@/app/BackendWaitMessage';
import { BackendStartupError } from '@/lib/api/backendConnection';
import { AUTH } from '@/features/auth/useAuth';

const VerifyEmail = () => {
  const { code } = useParams();
  const queryClient = useQueryClient();
  const { isPending, isSuccess, isError, error, mutate } = useMutation({
    mutationFn: verifyEmail,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [AUTH] }),
  });
  const startupFailed = error instanceof BackendStartupError;
  const hasValidCode = Boolean(code && /^[a-f0-9]{64}$/.test(code));
  const navigate = useNavigate();

  const { surface } = useSemanticColors();
  return (
    <>
      <DarkModeToggle position="absolute" inset="10px 20px auto auto" />
      <Flex minH="100dvh" align="center" justify="center">
        <Stack gap={8} align="center">
          <Image
            fit="fill"
            cursor="pointer"
            w={{ base: 150, md: 200 }}
            src="/images/logos/logo-text.png"
            alt="Muminbook Logo"
            onClick={() => navigate('/')}
          />
          {(isSuccess || isError || !hasValidCode) && (
            <Alert.Root
              status={isSuccess ? 'success' : 'error'}
              role={isSuccess ? 'status' : 'alert'}
              w="fit-content"
            >
              <Alert.Indicator />
              {isSuccess
                ? 'Email verified'
                : startupFailed
                  ? error.message
                  : 'Could not verify email'}
            </Alert.Root>
          )}
          <Stack
            rounded="sm"
            bg={surface.elevated}
            boxShadow="md"
            p={3}
            minW={{ base: 300, sm: 400 }}
            maxW={{ base: 300, sm: 400 }}
            gap={2}
          >
            <VStack align="center" gap={4}>
              {hasValidCode && code && !isSuccess && (
                <Button loading={isPending} onClick={() => mutate(code)}>
                  Verify email
                </Button>
              )}
              {isPending && <BackendWaitMessage />}
              {isSuccess && (
                <Text>
                  Add and verify a backup email in{' '}
                  <ChakraLink asChild>
                    <Link to="/profile">Profile</Link>
                  </ChakraLink>{' '}
                  so you can recover your account if you lose access to this
                  inbox.
                </Text>
              )}
              {((isError && !startupFailed) || !hasValidCode) && (
                <Text>
                  The link is either invalid or expired.{' '}
                  <ChakraLink asChild>
                    <Link to="/email/reverify" replace>
                      Get a new link
                    </Link>
                  </ChakraLink>
                </Text>
              )}
              <ChakraLink asChild>
                <Link to="/" replace>
                  Back to home
                </Link>
              </ChakraLink>
            </VStack>
          </Stack>
        </Stack>
      </Flex>
    </>
  );
};

export default VerifyEmail;
