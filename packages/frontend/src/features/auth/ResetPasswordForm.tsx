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
import { BackendWaitMessage } from '@/app/shell/BackendWaitMessage';

export const ResetPasswordForm = ({ code }) => {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const usablePassword =
    password.length >= 6 && new TextEncoder().encode(password).length <= 72;

  const {
    mutate: resetUserPassword,
    isPending,
    isSuccess,
    isError,
    error,
  } = useMutation({
    mutationFn: resetPassword,
  });

  function submit() {
    if (usablePassword && password === confirmation && !isPending) {
      resetUserPassword({ password, verificationCode: code });
    }
  }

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
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
              }}
              autoFocus
              autoComplete="new-password"
              aria-label="New password"
              placeholder="New Password"
              size={{ base: 'sm', md: 'md' }}
            />
          </Field.Root>
          <Field.Root
            id="confirm-new-password"
            invalid={Boolean(confirmation && confirmation !== password)}
          >
            <PasswordInput
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submit();
              }}
              autoComplete="new-password"
              aria-label="Confirm new password"
              placeholder="Confirm new password"
              size={{ base: 'sm', md: 'md' }}
            />
            <Field.ErrorText>Passwords must match.</Field.ErrorText>
          </Field.Root>
          <Button
            my={2}
            loading={isPending}
            disabled={!usablePassword || password !== confirmation}
            onClick={submit}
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
