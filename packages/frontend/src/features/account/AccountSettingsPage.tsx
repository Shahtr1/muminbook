import {
  Alert,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import API from '@/lib/api/apiClient';

export function AccountSettingsPage() {
  const { surface, border, text } = useSemanticColors();
  return (
    <Stack
      as="main"
      aria-label="Settings & Privacy"
      maxW="48rem"
      px={{ base: 4, md: 6 }}
      py={{ base: 6, md: 10 }}
      mx="auto"
      gap={5}
    >
      <Heading as="h1" size="2xl">
        Settings & Privacy
      </Heading>
      <Stack
        p={{ base: 4, md: 6 }}
        gap={3}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h2" size="md">
          Account
        </Heading>
        <AccountConfirmation action="deactivation" />
      </Stack>
      <Stack
        p={{ base: 4, md: 6 }}
        gap={3}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h2" size="md">
          Permanent deletion
        </Heading>
        <AccountConfirmation action="deletion" />
      </Stack>
      <Flex gap={4} color={text.secondary} wrap="wrap">
        <Link to="/terms">Terms</Link>
        <Link to="/privacy-policy">Privacy Policy</Link>
        <Link to="/cookies">Cookies</Link>
      </Flex>
    </Stack>
  );
}

type AccountAction = 'deactivation' | 'deletion';

export function AccountConfirmation({
  action,
  deactivated = false,
}: {
  action: AccountAction;
  deactivated?: boolean;
}) {
  const [step, setStep] = useState<'closed' | 'password' | 'code'>('closed');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const deleting = action === 'deletion';
  const endpoint = deactivated
    ? `/auth/deactivated/${action}`
    : `/user/account/${action}`;
  const send = useMutation({
    mutationFn: (password: string) =>
      API.post(`${endpoint}/code`, { password }),
    onSuccess: () => setStep('code'),
  });
  const complete = useMutation({
    mutationFn: (code: string) => API.post(endpoint, { code }),
    onSuccess: () => {
      queryClient.clear();
      navigate('/login', {
        replace: true,
        state: { deletionRequested: deleting },
      });
    },
  });
  const error = send.error ?? complete.error;

  return (
    <Stack gap={3}>
      {deleting ? (
        <Stack gap={2}>
          <Text>
            Deleting your account permanently removes your profile and settings,
            Explorer files and folders (including Trash), and Suhuf workspaces.
            Links shared through Muminbook will stop working. Copies stored on
            other services are managed there.
          </Text>
          <Text fontWeight="semibold">
            You cannot recover the account or its data after deletion.
          </Text>
          {!deactivated && (
            <Button variant="ghost" alignSelf="start" asChild>
              <Link to="/profile#downloads">Download your data first</Link>
            </Button>
          )}
        </Stack>
      ) : (
        <Text>
          Deactivation signs you out on all devices. Your data stays stored
          until you decide to reactivate or permanently delete your account.
        </Text>
      )}
      {step === 'closed' ? (
        <Button
          alignSelf="start"
          variant="outline"
          colorPalette={deleting ? 'red' : undefined}
          onClick={() => setStep('password')}
        >
          {deleting ? 'Start account deletion' : 'Deactivate account'}
        </Button>
      ) : (
        <Stack asChild gap={3}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              if (step === 'code')
                complete.mutate(String(data.get('code') ?? ''));
              else send.mutate(String(data.get('password') ?? ''));
            }}
          >
            {step === 'code' ? (
              <Field.Root required>
                <Field.Label>Email confirmation code</Field.Label>
                <Input
                  key="code"
                  name="code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                />
                <Field.HelperText>
                  Enter the six-digit code sent to your account email.
                  {deleting && ' Permanent deletion cannot be undone.'}
                </Field.HelperText>
              </Field.Root>
            ) : (
              <Field.Root required>
                <Field.Label>Current password</Field.Label>
                <Input
                  type="password"
                  autoComplete="current-password"
                  name="password"
                />
              </Field.Root>
            )}
            {error && (
              <Alert.Root status="error">
                <Alert.Indicator />
                <Alert.Title>
                  {error.message ?? 'Couldn’t complete your request.'}
                </Alert.Title>
              </Alert.Root>
            )}
            <Flex gap={2} wrap="wrap">
              <Button
                type="submit"
                colorPalette={deleting && step === 'code' ? 'red' : undefined}
                loading={send.isPending || complete.isPending}
              >
                {step === 'code'
                  ? deleting
                    ? 'Permanently delete account'
                    : 'Confirm deactivation'
                  : 'Email confirmation code'}
              </Button>
              <Button
                variant="outline"
                disabled={send.isPending || complete.isPending}
                onClick={() => {
                  setStep('closed');
                  send.reset();
                  complete.reset();
                }}
              >
                Cancel
              </Button>
              {step === 'code' && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    complete.reset();
                    setStep('password');
                  }}
                >
                  Request a new code
                </Button>
              )}
            </Flex>
          </form>
        </Stack>
      )}
    </Stack>
  );
}
