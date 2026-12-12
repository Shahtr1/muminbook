import {
  Alert,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import API from '@muminbook/web/transport';
import type { AdminUser } from './adminUsers.service';

type StateAction = 'suspend' | 'restore' | 'delete';
const labels = {
  suspend: 'Suspend account',
  restore: 'Restore account',
  delete: 'Permanently delete account',
};

export function AdminAccountState({ user }: { user: AdminUser }) {
  const { surface, border, text, brand } = useSemanticColors();
  const [action, setAction] = useState<StateAction>();
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (data: {
      action: StateAction;
      reason?: string;
      password?: string;
    }) =>
      API.post<{ emailSent: boolean }>(
        `/admin/users/${encodeURIComponent(user._id)}/state/${data.action}`,
        { reason: data.reason, password: data.password, confirm: true }
      ),
    onSuccess: () => {
      setAction(undefined);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', 'user', user._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['admin', 'audit', user._id],
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
      ]),
  });

  if (user.roles.includes('admin')) return null;
  const accessAction =
    user.accountStatus === 'suspended' ? 'restore' : 'suspend';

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
        Account status controls
      </Heading>
      {user.accountStatus === 'deleting' ? (
        <Text>Permanent deletion is in progress.</Text>
      ) : (
        <Flex gap={2} wrap="wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              update.reset();
              setAction(accessAction);
            }}
          >
            {labels[accessAction]}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              update.reset();
              setAction('delete');
            }}
          >
            {labels.delete}
          </Button>
        </Flex>
      )}
      {action && (
        <Stack asChild gap={3}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              update.mutate({
                action,
                reason: String(values.get('reason') ?? '') || undefined,
                password: values.get('password')?.toString(),
              });
            }}
          >
            <Text>
              {action === 'delete'
                ? 'This permanently removes the account and its owned data.'
                : action === 'suspend'
                  ? 'This blocks sign-in and signs the user out on all devices.'
                  : 'This lifts the suspension and restores the previous account status.'}
            </Text>
            <Field.Root required={action !== 'restore'}>
              <Field.Label>Reason</Field.Label>
              <Textarea
                name="reason"
                minLength={3}
                maxLength={500}
                bg={surface.base}
                color={text.primary}
                borderWidth="1px"
                borderColor={border.default}
                _focusVisible={{
                  borderColor: brand.solid,
                  outlineColor: brand.solid,
                }}
              />
            </Field.Root>
            {action === 'delete' && (
              <Field.Root required>
                <Field.Label>Your admin password</Field.Label>
                <Input
                  type="password"
                  autoComplete="current-password"
                  name="password"
                />
              </Field.Root>
            )}
            <Flex gap={2} wrap="wrap">
              <Button
                type="submit"
                variant={action === 'restore' ? 'solid' : 'danger'}
                loading={update.isPending}
              >
                Confirm {labels[action].toLowerCase()}
              </Button>
              <Button
                variant="outline"
                disabled={update.isPending}
                onClick={() => setAction(undefined)}
              >
                Cancel
              </Button>
            </Flex>
          </form>
        </Stack>
      )}
      {update.isSuccess && (
        <Text role="status">
          {update.data.emailSent
            ? 'Account updated and notification sent.'
            : 'Account updated. The notification email could not be sent.'}
        </Text>
      )}
      {update.isError && (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>
            {update.error.message ?? 'Couldn’t update this account.'}
          </Alert.Title>
        </Alert.Root>
      )}
    </Stack>
  );
}
