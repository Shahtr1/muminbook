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
import { reverifyEmail } from '@/features/auth/auth.service';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { BackendWaitMessage } from '@/app/BackendWaitMessage';

const ReverifyEmail = () => {
  const { surface } = useSemanticColors();
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [unknownError, setUnknownError] = useState(false);
  const {
    mutate: sendEmailReverify,
    isPending,
    isSuccess,
  } = useMutation({
    mutationFn: reverifyEmail,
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
    sendEmailReverify(email);
  };

  const navigate = useNavigate();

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
              <Alert.Root status="success">
                <Alert.Indicator />
                If this email exists, please check your inbox for further
                instructions.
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
                    placeholder="Email address to reverify"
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
                  Reverify Email
                </Button>
                {isPending && <BackendWaitMessage />}
              </>
            )}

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

export default ReverifyEmail;
