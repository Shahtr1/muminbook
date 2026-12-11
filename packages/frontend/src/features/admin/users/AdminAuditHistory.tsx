import { Alert, Heading, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { getAdminAudit } from './adminUsers.service';

const actionLabels: Record<string, string> = {
  invite: 'Invitation sent',
  'send-verification': 'Verification email requested',
  'send-password-reset': 'Password reset link requested',
  'revoke-sessions': 'Sign out all devices requested',
  suspend: 'Account suspended',
  restore: 'Account suspension lifted',
  delete: 'Permanent account deletion requested',
};

export function AdminAuditHistory({ userId }: { userId: string }) {
  const { surface, border, text } = useSemanticColors();
  const { data, isPending, isError } = useQuery({
    queryKey: ['admin', 'audit', userId],
    queryFn: ({ signal }) => getAdminAudit(userId, signal),
  });
  const dateTime = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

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
        Admin action history
      </Heading>
      {isPending && <Skeleton height="8" aria-label="Loading admin history" />}
      {isError && (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>Couldn’t load admin history.</Alert.Title>
        </Alert.Root>
      )}
      {data?.length === 0 && (
        <Text color={text.secondary}>No admin actions recorded.</Text>
      )}
      {data?.map((event) => (
        <Stack key={event._id} gap={0}>
          <Text fontWeight="semibold">
            {actionLabels[event.action] ?? event.action} · {event.outcome}
          </Text>
          <Text fontSize="sm" color={text.secondary} overflowWrap="anywhere">
            {dateTime.format(new Date(event.createdAt))} · Admin {event.actorId}
          </Text>
          {event.reason && <Text fontSize="sm">{event.reason}</Text>}
        </Stack>
      ))}
    </Stack>
  );
}
