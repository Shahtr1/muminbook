import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Flex,
  Image,
  Input,
  Link as ChakraLink,
  Stack,
  Text,
  Field,
} from '@chakra-ui/react';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { XAlert } from '@muminbook/web/ui/XAlert';
import { sendPasswordResetEmail } from '@/features/auth/auth.service';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { BackendWaitMessage } from '@/app/BackendWaitMessage';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [unknownError, setUnknownError] = useState(false);
  const { surface } = useSemanticColors();
  const {
    mutate: sendPasswordReset,
    isPending,
    isSuccess,
  } = useMutation({
    mutationFn: sendPasswordResetEmail,
    onError: ({ errors }) => {
      let hasError = false;
      if (errors && errors.length > 0) {
        errors.forEach((err) => {
          if (err?.message?.includes('email')) {
            hasError = true;
            setErrorMessage(err.message);
          }
        });
      }
      setUnknownError(!hasError);
    },
  });

  const processAndSend = (email) => {
    setErrorMessage('');
    sendPasswordReset(email);
  };

  const navigate = useNavigate();

  return (
    <>
      <DarkModeToggle position="absolute" inset="10px 20px auto auto" />
      <Flex minH="100dvh" align="center" justify="center">
        <Stack gap={8} align="center">
          <Image
            fit="fill"
            w={{ base: 150, md: 200 }}
            src="/images/logos/logo-text.png"
            alt="Muminbook Logo"
            onClick={() => navigate('/')}
            cursor="pointer"
          />
          <Stack
            rounded="sm"
            bg={surface.elevated}
            boxShadow="md"
            p={3}
            minW={{ base: 300, sm: 400 }}
            maxW={{ base: 300, sm: 400 }}
            gap={2}
          >
            {unknownError && (
              <XAlert status="error" message="Something went wrong!"></XAlert>
            )}
            {isSuccess ? (
              <Alert.Root status="success" borderRadius="sm">
                <Alert.Indicator />
                If an account uses that address, you’ll receive a password reset
                link.
              </Alert.Root>
            ) : (
              <>
                <Field.Root id="email" invalid={!!errorMessage}>
                  <Input
                    autoFocus
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMessage('');
                    }}
                    placeholder="Email address"
                    size={{ base: 'sm', md: 'md' }}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && processAndSend(email)
                    }
                  />
                  <Field.ErrorText>{errorMessage}</Field.ErrorText>
                </Field.Root>

                <Button
                  my={2}
                  size={{ base: 'sm', md: 'md' }}
                  loading={isPending}
                  disabled={!email}
                  onClick={() => processAndSend(email)}
                >
                  Reset password
                </Button>
                {isPending && <BackendWaitMessage />}
              </>
            )}

            <ChakraLink asChild alignSelf="center" fontSize="sm">
              <Link to="/email/recovery">I can’t access my email</Link>
            </ChakraLink>
            <Text textAlign="center" fontSize="sm">
              Go back to{' '}
              <ChakraLink asChild>
                <Link to="/login" replace>
                  Sign in
                </Link>
              </ChakraLink>
              &nbsp;or&nbsp;
              <ChakraLink asChild>
                <Link to="/register" replace>
                  Sign up
                </Link>
              </ChakraLink>
            </Text>
          </Stack>
        </Stack>
      </Flex>
    </>
  );
};

export default ForgotPassword;
