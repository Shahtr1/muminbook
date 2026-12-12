import { Alert, Button, Flex, Heading, Stack, Text } from '@chakra-ui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { runAdminAction, type AdminUser } from './adminUsers.service';

const actions = [
  {
    action: 'send-verification',
    label: 'Resend verification email',
    message: 'Verification email sent.',
  },
  {
    action: 'send-password-reset',
    label: 'Send password reset link',
    message: 'Password reset email sent.',
  },
  {
    action: 'revoke-sessions',
    label: 'Sign out all devices',
    message: 'All devices were signed out.',
  },
] as const;

export function AdminSupportActions({ user }: { user: AdminUser }) {
  const { surface, border } = useSemanticColors();
  const { confirm } = useModal();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (action: (typeof actions)[number]) =>
      runAdminAction(user._id, action.action),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', 'user', user._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['admin', 'audit', user._id],
        }),
      ]),
  });

  async function run(action: (typeof actions)[number]) {
    const accepted = await confirm({
      title: action.label,
      body: user.email,
      yesLabel: action.label,
    });
    if (accepted) mutation.mutate(action);
  }

  return (
    <Stack
      p={4}
      gap={3}
      bg={surface.elevated}
      borderWidth="1px"
      borderColor={border.subtle}
      borderRadius="xl"
    >
      <Heading as="h2" size="md">
        Account support
      </Heading>
      <Flex gap={2} wrap="wrap">
        {actions
          .filter(
            ({ action }) => action !== 'send-verification' || !user.verified
          )
          .map((action) => (
            <Button
              key={action.action}
              variant="outline"
              size="sm"
              disabled={mutation.isPending}
              loading={
                mutation.isPending &&
                mutation.variables?.action === action.action
              }
              onClick={() => void run(action)}
            >
              {action.label}
            </Button>
          ))}
      </Flex>
      {mutation.isSuccess && (
        <Text role="status">{mutation.variables.message}</Text>
      )}
      {mutation.isError && (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>{mutation.error.message}</Alert.Title>
        </Alert.Root>
      )}
    </Stack>
  );
}
