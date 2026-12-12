import {
  Alert,
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import API from '@muminbook/web/transport';
import { formatAccountDate } from './adminUsers.service';

type Invitation = {
  _id: string;
  email: string;
  status: 'accepted' | 'pending' | 'expired';
  expiresAt: string;
  acceptedAt?: string;
};

export function AdminInvitationsPage() {
  const { surface, border, text } = useSemanticColors();
  const client = useQueryClient();
  const key = ['admin', 'invitations'];
  const list = useQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      API.get<Invitation[]>('/admin/invitations', { signal }),
  });
  const send = useMutation({
    mutationFn: (email: string) => API.post('/admin/invitations', { email }),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });

  return (
    <Stack as="main" aria-label="Invitations" gap={5} maxW="62rem" mx="auto">
      <Button asChild variant="outline" size="sm" alignSelf="start">
        <Link to="/admin/users">Back to users</Link>
      </Button>
      <Heading as="h1" size="2xl">
        Invitations
      </Heading>
      <Stack
        p={4}
        gap={4}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h2" size="md">
          Invite a user
        </Heading>
        <Stack asChild gap={3}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const email = new FormData(event.currentTarget).get('email');
              if (typeof email === 'string') send.mutate(email);
            }}
          >
            <Field.Root required>
              <Field.Label>Email address</Field.Label>
              <Input name="email" type="email" maxLength={255} />
            </Field.Root>
            <Button type="submit" alignSelf="start" loading={send.isPending}>
              Send invitation
            </Button>
            {send.isSuccess && <Text role="status">Invitation sent.</Text>}
            {send.isError && (
              <Alert.Root status="error">
                <Alert.Indicator />
                <Alert.Title>
                  {send.error.message ?? 'Couldn’t send the invitation.'}
                </Alert.Title>
              </Alert.Root>
            )}
          </form>
        </Stack>
      </Stack>
      <Stack
        p={4}
        gap={3}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h2" size="md">
          Recent invitations
        </Heading>
        {list.isPending && <Skeleton height="10" />}
        {list.isError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>Couldn’t load invitations.</Alert.Title>
          </Alert.Root>
        )}
        {list.data?.length === 0 && (
          <Text color={text.secondary}>No invitations sent yet.</Text>
        )}
        {list.data?.map((invite) => (
          <Flex
            key={invite._id}
            justify="space-between"
            align="center"
            gap={3}
            borderTopWidth="1px"
            borderColor={border.subtle}
            pt={3}
          >
            <Box minW={0}>
              <Text fontWeight="semibold" overflowWrap="anywhere">
                {invite.email}
              </Text>
              <Text fontSize="sm" color={text.secondary}>
                {invite.acceptedAt
                  ? `Accepted ${formatAccountDate(invite.acceptedAt)}`
                  : `Expires ${formatAccountDate(invite.expiresAt)}`}
              </Text>
            </Box>
            <Badge textTransform="capitalize">{invite.status}</Badge>
          </Flex>
        ))}
      </Stack>
    </Stack>
  );
}
