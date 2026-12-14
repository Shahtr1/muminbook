import {
  Alert,
  Box,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import useAuth, { AUTH } from '@/features/auth/useAuth';
import type { User } from './types';
import { updateProfile } from './user.service';
import { ProfileDownloads } from './ProfileDownloads';
import { BackupEmailSettings } from './BackupEmailSettings';
import { QuranSyncNotice } from '@muminbook/admin';

export function ProfilePage() {
  const { user } = useAuth();
  const { surface, border, text } = useSemanticColors();
  const [editing, setEditing] = useState(false);
  const { hash } = useLocation();
  const downloads = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hash === '#downloads' && !editing && user) {
      downloads.current?.focus({ preventScroll: true });
      downloads.current?.scrollIntoView({ block: 'start' });
    }
  }, [hash, editing, user]);
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (changes) => {
      queryClient.setQueryData<User>(
        [AUTH],
        (current) => current && { ...current, ...changes }
      );
      setEditing(false);
    },
  });

  if (!user) return null;
  const dateOfBirth = user.dateOfBirth?.slice(0, 10) ?? '';

  return (
    <Stack
      as="main"
      aria-label="Profile"
      maxW="48rem"
      px={{ base: 4, md: 6 }}
      py={{ base: 6, md: 10 }}
      mx="auto"
      gap={5}
    >
      <Box>
        <Heading as="h1" size="2xl">
          Profile
        </Heading>
        <Text mt={1} color={text.secondary}>
          {user.firstname} {user.lastname}
        </Text>
      </Box>
      {user.roles?.includes('admin') && <QuranSyncNotice />}
      <Stack
        p={{ base: 4, md: 6 }}
        gap={4}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Flex align="center" justify="space-between" gap={2}>
          <Heading as="h2" size="md">
            Personal details
          </Heading>
          {!editing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                save.reset();
                setEditing(true);
              }}
            >
              Edit
            </Button>
          )}
        </Flex>
        {editing ? (
          <Stack asChild gap={4}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const values = new FormData(event.currentTarget);
                const field = (key: string) => String(values.get(key) ?? '');
                save.mutate({
                  firstname: field('firstname'),
                  lastname: field('lastname'),
                  dateOfBirth: field('dateOfBirth'),
                  gender: field('gender'),
                });
              }}
            >
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Field.Root required>
                  <Field.Label>First name</Field.Label>
                  <Input
                    name="firstname"
                    defaultValue={user.firstname}
                    minLength={2}
                    maxLength={50}
                  />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Last name</Field.Label>
                  <Input
                    name="lastname"
                    defaultValue={user.lastname}
                    minLength={2}
                    maxLength={50}
                  />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Date of birth</Field.Label>
                  <Input
                    name="dateOfBirth"
                    type="date"
                    defaultValue={dateOfBirth}
                  />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Gender</Field.Label>
                  <NativeSelect.Root>
                    <NativeSelect.Field
                      name="gender"
                      defaultValue={user.gender ?? ''}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
              </SimpleGrid>
              {save.isError && (
                <Alert.Root status="error">
                  <Alert.Indicator />
                  <Alert.Title>{save.error.message}</Alert.Title>
                </Alert.Root>
              )}
              <Flex gap={2} justify="end">
                <Button
                  variant="outline"
                  disabled={save.isPending}
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
                <Button loading={save.isPending} type="submit">
                  Save
                </Button>
              </Flex>
            </form>
          </Stack>
        ) : (
          <SimpleGrid as="dl" columns={{ base: 1, sm: 2 }} gap={4}>
            {[
              ['First name', user.firstname],
              ['Last name', user.lastname],
              ['Date of birth', dateOfBirth || 'Unknown'],
              [
                'Gender',
                user.gender === 'male'
                  ? 'Male'
                  : user.gender === 'female'
                    ? 'Female'
                    : 'Unknown',
              ],
            ].map(([label, value]) => (
              <Box key={label}>
                <Text as="dt" fontSize="sm" color={text.secondary}>
                  {label}
                </Text>
                <Text as="dd" fontWeight="semibold" overflowWrap="anywhere">
                  {value}
                </Text>
              </Box>
            ))}
          </SimpleGrid>
        )}
      </Stack>
      <Stack
        p={{ base: 4, md: 6 }}
        gap={2}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
      >
        <Heading as="h2" size="md">
          Account security
        </Heading>
        <Text overflowWrap="anywhere">{user.email}</Text>
        {user.verified === false ? (
          <Alert.Root
            status="warning"
            rounded="md"
            alignItems="flex-start"
            w="full"
          >
            <Alert.Indicator />
            <Alert.Content gap={2}>
              <Alert.Title>Primary email needs verification</Alert.Title>
              <Button
                asChild
                variant="outline"
                alignSelf="start"
                size="sm"
                color="inherit"
                borderColor="currentColor"
              >
                <Link to="/email/reverify">Verify your email</Link>
              </Button>
            </Alert.Content>
          </Alert.Root>
        ) : (
          <Text color={text.secondary} fontSize="sm">
            Verified email
          </Text>
        )}
        <BackupEmailSettings user={user} />
      </Stack>
      {!editing && (
        <Stack
          p={{ base: 4, md: 6 }}
          gap={2}
          bg={surface.elevated}
          borderWidth="1px"
          borderColor={border.subtle}
          borderRadius="xl"
          id="downloads"
          ref={downloads}
          tabIndex={-1}
        >
          <Heading as="h2" size="md">
            Your data
          </Heading>
          <ProfileDownloads />
        </Stack>
      )}
    </Stack>
  );
}
