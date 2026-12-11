import {
  Alert,
  Button,
  Field,
  Flex,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import API from '@/lib/api/apiClient';
import { AUTH } from '@/features/auth/useAuth';
import type { User } from './types';

export function BackupEmailSettings({ user }: { user: User }) {
  const [step, setStep] = useState<'closed' | 'address' | 'code'>(
    user.backupPending ? 'code' : 'closed'
  );
  const client = useQueryClient();
  const send = useMutation({
    mutationFn: (data: { address: string; password: string }) =>
      API.post('/user/account/backup-email/code', data),
    onSuccess: () => setStep('code'),
  });
  const verify = useMutation({
    mutationFn: (code: string) =>
      API.post('/user/account/backup-email', { code }),
    onSuccess: async () => {
      setStep('closed');
      await client.invalidateQueries({ queryKey: [AUTH] });
    },
  });
  const error = send.error ?? verify.error;
  const verificationPending = step === 'code';

  return (
    <Stack gap={2} pt={3}>
      <Text fontWeight="semibold">Backup email</Text>
      {user.backupEmail && (
        <Text overflowWrap="anywhere">{user.backupEmail} · Verified</Text>
      )}
      {(!user.backupEmail || verificationPending) && (
        <Alert.Root
          status="warning"
          rounded="md"
          alignItems="flex-start"
          w="full"
        >
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {verificationPending
                ? 'Backup email needs verification'
                : 'Backup email missing'}
            </Alert.Title>
            <Alert.Description>
              {!user.verified
                ? 'Verify your primary email before setting up a backup email.'
                : verificationPending
                  ? 'Enter the code sent to your backup email to finish setup.'
                  : 'A verified backup email is required to recover your account if you lose access to your primary email.'}
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      {step === 'closed' ? (
        <Button
          alignSelf="start"
          variant="outline"
          size="sm"
          disabled={!user.verified}
          onClick={() => setStep('address')}
        >
          {user.backupEmail ? 'Change backup email' : 'Add a backup email'}
        </Button>
      ) : (
        <Stack asChild gap={3}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              if (step === 'code')
                verify.mutate(String(values.get('code') ?? ''));
              else
                send.mutate({
                  address: String(values.get('address') ?? ''),
                  password: String(values.get('password') ?? ''),
                });
            }}
          >
            {step === 'code' ? (
              <Field.Root required>
                <Field.Label>Backup email code</Field.Label>
                <Input
                  name="code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                />
              </Field.Root>
            ) : (
              <>
                <Field.Root required>
                  <Field.Label>Backup email address</Field.Label>
                  <Input type="email" name="address" autoComplete="email" />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Current password</Field.Label>
                  <Input
                    type="password"
                    name="password"
                    autoComplete="current-password"
                  />
                </Field.Root>
              </>
            )}
            <Flex gap={2} wrap="wrap">
              <Button
                size="sm"
                type="submit"
                loading={send.isPending || verify.isPending}
              >
                {step === 'code'
                  ? 'Verify backup email'
                  : 'Send verification code'}
              </Button>
              {step === 'code' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    verify.reset();
                    setStep('address');
                  }}
                >
                  Request a new code
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={send.isPending || verify.isPending}
                onClick={() => {
                  send.reset();
                  verify.reset();
                  setStep('closed');
                }}
              >
                Cancel
              </Button>
            </Flex>
            {error && (
              <Alert.Root status="error">
                <Alert.Indicator />
                <Alert.Title>
                  {error.message ?? 'Couldn’t verify your backup email.'}
                </Alert.Title>
              </Alert.Root>
            )}
          </form>
        </Stack>
      )}
      {verify.isSuccess && (
        <Text role="status">Your backup email is verified.</Text>
      )}
    </Stack>
  );
}
