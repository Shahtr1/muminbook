import { Alert, Button, Heading, Stack, Text } from '@chakra-ui/react';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import API from '@/lib/api/apiClient';
import { ProfileDownloads } from './ProfileDownloads';
import { AccountConfirmation } from './AccountSettingsPage';

export function DeactivatedAccountPage() {
  const navigate = useNavigate();
  const { surface, border } = useSemanticColors();
  const reactivate = useMutation({
    mutationFn: () => API.post('/auth/deactivated/reactivate'),
    onSuccess: () =>
      navigate('/login', {
        replace: true,
        state: { accountReactivated: true },
      }),
  });

  return (
    <Stack as="main" maxW="38rem" mx="auto" my={{ base: 4, md: 12 }} px={4}>
      <Stack
        gap={4}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
        p={{ base: 4, md: 6 }}
      >
        <Heading as="h1" size="xl">
          Your account is deactivated
        </Heading>
        <Text>
          Your data is still stored. You can reactivate your account or
          permanently delete it.
        </Text>
        <ProfileDownloads deactivated />
        {reactivate.isError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>
              {reactivate.error.message ?? 'Couldn’t reactivate your account.'}
            </Alert.Title>
          </Alert.Root>
        )}
        <Button
          alignSelf="start"
          loading={reactivate.isPending}
          onClick={() => reactivate.mutate()}
        >
          Reactivate account
        </Button>
        <AccountConfirmation action="deletion" deactivated />
        <Button alignSelf="start" variant="ghost" asChild>
          <Link to="/login">Back to sign-in</Link>
        </Button>
      </Stack>
    </Stack>
  );
}
