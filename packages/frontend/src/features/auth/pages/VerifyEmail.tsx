import {
  Alert,
  Flex,
  Image,
  Link as ChakraLink,
  Spinner,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { DarkModeToggle } from '@/ui/DarkModeToggle';
import { verifyEmail } from '@/features/auth/auth.service';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

const VerifyEmail = () => {
  const { code } = useParams();
  const { isPending, isSuccess, isError } = useQuery({
    queryKey: ['emailVerification', code],
    queryFn: () => verifyEmail(code),
  });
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
          <Alert.Root status={isSuccess ? 'success' : 'error'} w="fit-content">
            <Alert.Indicator />
            {isSuccess ? 'Email Verified!' : 'Invalid link'}
          </Alert.Root>
          <Stack
            rounded="sm"
            bg={surface.elevated}
            boxShadow="md"
            p={3}
            minW={{ base: 300, sm: 400 }}
            maxW={{ base: 300, sm: 400 }}
            gap={2}
          >
            {isPending ? (
              <Spinner />
            ) : (
              <VStack align="center" gap={4}>
                {isError && (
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
            )}
          </Stack>
        </Stack>
      </Flex>
    </>
  );
};

export default VerifyEmail;
