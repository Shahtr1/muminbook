import { useState } from 'react';
import {
  Alert,
  Button,
  Flex,
  Input,
  Link as ChakraLink,
  Field,
} from '@chakra-ui/react';
import { InputGroup, InputRightElement } from '@/ui/forms/InputGroup';

import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { XEyeIcon } from '@/ui/forms/XEyeIcon';
import { XAlert } from '@/ui/XAlert';
import { resetPassword } from '@/features/auth/auth.service';

export const ResetPasswordForm = ({ code }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    mutate: resetUserPassword,
    isPending,
    isSuccess,
    isError,
    error,
  } = useMutation({
    mutationFn: resetPassword,
  });

  const togglePassword = () => setShowPassword(!showPassword);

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
            <InputGroup>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' &&
                  resetUserPassword({
                    password,
                    verificationCode: code,
                  })
                }
                autoFocus
                placeholder="New Password"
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
        </>
      )}
    </>
  );
};
