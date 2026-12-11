import { useState } from 'react';
import {
  Alert,
  Button,
  Flex,
  Link as ChakraLink,
  Field,
} from '@chakra-ui/react';
import { PasswordInput } from '@muminbook/web/ui/forms/PasswordInput';

import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { XAlert } from '@muminbook/web/ui/XAlert';
import { resetPassword } from '@/features/auth/auth.service';
import { BackendWaitMessage } from '@/app/BackendWaitMessage';

export const ResetPasswordForm = ({ code }) => {
  const [password, setPassword] = useState('');

  const {
    mutate: resetUserPassword,
    isPending,
    isSuccess,
    isError,
    error,
  } = useMutation({
    mutationFn: resetPassword,
  });

  return (
    <>
      {isError && (
        <XAlert
          status="error"
          message={error?.message || 'An error occurred'}
        ></XAlert>
      )}
      {isSuccess ? (
        <Flex w="100%" align="center" flexDirection="column">
          <Alert.Root status="success" mb={3}>
            <Alert.Indicator />
            Password updated successfully!
          </Alert.Root>
          <ChakraLink asChild>
            <Link to="/login" replace>
              Sign in
            </Link>
          </ChakraLink>
        </Flex>
      ) : (
        <>
          <Field.Root id="password">
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                resetUserPassword({ password, verificationCode: code })
              }
              autoFocus
              placeholder="New Password"
              size={{ base: 'sm', md: 'md' }}
            />
          </Field.Root>
          <Button
            my={2}
            loading={isPending}
            disabled={password.length < 6}
            onClick={() =>
              resetUserPassword({ password, verificationCode: code })
            }
            size={{ base: 'sm', md: 'md' }}
          >
            Reset Password
          </Button>
          {isPending && <BackendWaitMessage />}
        </>
      )}
    </>
  );
};
