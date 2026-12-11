import {
  Alert,
  Button,
  Field,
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

const steps = [
  {
    label: 'Current account email',
    name: 'email',
    type: 'email',
    button: 'Send code to backup email',
    endpoint: '/code',
  },
  {
    label: 'Code from your backup email',
    name: 'code',
    type: 'text',
    button: 'Verify backup email',
    endpoint: '/verify',
  },
  {
    label: 'New primary email',
    name: 'address',
    type: 'email',
    button: 'Send code to new email',
    endpoint: '/new/code',
  },
  {
    label: 'Code from your new email',
    name: 'code',
    type: 'text',
    button: 'Verify and update email',
    endpoint: '/new/verify',
  },
] as const;

export function RecoverEmailPage() {
  const [index, setIndex] = useState(0);
  const [email, setEmail] = useState('');
  const [ticket, setTicket] = useState('');
  const step = steps[index];
  const { surface, border, text } = useSemanticColors();
  const navigate = useNavigate();
  const client = useQueryClient();
  const submit = useMutation({
    mutationFn: (value: string) =>
      API.post<{ ticket?: string }>(`/auth/email/recovery${step.endpoint}`, {
        email,
        ticket,
        [step.name]: value,
      }),
    onSuccess: (result, value) => {
      if (index === 0) setEmail(value);
      if (result.ticket) setTicket(result.ticket);
      if (index === steps.length - 1) {
        client.clear();
        navigate('/login', { replace: true, state: { emailRecovered: true } });
      } else setIndex((current) => current + 1);
    },
  });

  return (
    <Stack as="main" maxW="36rem" mx="auto" my={{ base: 4, md: 12 }} px={4}>
      <Stack
        p={{ base: 4, md: 6 }}
        gap={4}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h1" size="xl">
          Recover your account email
        </Heading>
        {index < 2 && (
          <Text color={text.secondary}>
            Use the backup email you verified in your profile. If you haven’t
            verified one, try recovering your original inbox through your email
            provider.
          </Text>
        )}
        {index === 1 && (
          <Text role="status">
            If recovery is available, we sent a code to your backup email.
          </Text>
        )}
        <Stack asChild gap={3}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get(step.name);
              if (typeof value === 'string') submit.mutate(value);
            }}
          >
            <Field.Root required>
              <Field.Label>{step.label}</Field.Label>
              <Input
                key={index}
                name={step.name}
                type={step.type}
                autoComplete={step.name === 'code' ? 'one-time-code' : 'email'}
                inputMode={step.name === 'code' ? 'numeric' : 'email'}
                pattern={step.name === 'code' ? '[0-9]{6}' : undefined}
                maxLength={step.name === 'code' ? 6 : 255}
              />
            </Field.Root>
            {submit.isError && (
              <Alert.Root status="error">
                <Alert.Indicator />
                <Alert.Title>
                  {submit.error.message ??
                    'Couldn’t continue account recovery.'}
                </Alert.Title>
              </Alert.Root>
            )}
            <Button alignSelf="start" type="submit" loading={submit.isPending}>
              {step.button}
            </Button>
          </form>
        </Stack>
        {index > 0 && (
          <Button
            alignSelf="start"
            variant="ghost"
            onClick={() => {
              setIndex(0);
              setTicket('');
              submit.reset();
            }}
          >
            Start over
          </Button>
        )}
        <Button alignSelf="start" variant="ghost" asChild>
          <Link to="/login">Back to sign-in</Link>
        </Button>
      </Stack>
    </Stack>
  );
}
