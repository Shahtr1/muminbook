import {
  Alert,
  Box,
  Button,
  Heading,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  formatAccountDate,
  formatAccountDateTime,
  getAdminUser,
} from './adminUsers.service';
import { AdminSupportActions } from './AdminSupportActions';
import { AdminAccountState } from './AdminAccountState';
import { AdminAuditHistory } from './AdminAuditHistory';

export function AdminUserDetailsPage() {
  const { id = '' } = useParams();
  const { search } = useLocation();
  const { surface, border, text } = useSemanticColors();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['admin', 'user', id],
    queryFn: ({ signal }) => getAdminUser(id, signal),
  });

  const details = data && [
    ['Email verification', data.verified ? 'Verified' : 'Unverified'],
    ['Account status', data.accountStatus],
    [
      'Current status since',
      formatAccountDateTime(data.accountStatusChangedAt),
    ],
    ['Roles', data.roles.join(', ') || 'Unknown'],
    ['Date of birth', data.dateOfBirth?.slice(0, 10) ?? 'Unknown'],
    [
      'Gender',
      data.gender === 'female'
        ? 'Female'
        : data.gender === 'male'
          ? 'Male'
          : 'Unknown',
    ],
    ['Signed up', formatAccountDateTime(data.createdAt)],
    ['Last successful sign-in', formatAccountDateTime(data.lastSignInAt)],
    ['Account ID', data._id],
  ];

  return (
    <Stack
      as="main"
      aria-label="Account details"
      gap={5}
      maxW="62rem"
      mx="auto"
    >
      <Button asChild variant="outline" size="sm" alignSelf="start">
        <Link to={`/admin/users${search}`}>Back to users</Link>
      </Button>
      {isPending && <Skeleton height="36" aria-label="Loading account" />}
      {isError && (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>Couldn’t load this account.</Alert.Title>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </Alert.Root>
      )}
      {data && (
        <>
          <Box>
            <Heading as="h1" size="2xl">
              {data.firstname} {data.lastname}
            </Heading>
            <Text color={text.secondary} overflowWrap="anywhere">
              {data.email}
            </Text>
          </Box>
          <Stack
            p={4}
            gap={4}
            bg={surface.elevated}
            borderWidth="1px"
            borderColor={border.subtle}
            borderRadius="xl"
          >
            <Heading as="h2" size="md">
              Account overview
            </Heading>
            <SimpleGrid as="dl" columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
              {details?.map(([label, value]) => (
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
              Active sessions
            </Heading>
            {data.sessions.length === 0 && (
              <Text color={text.secondary}>No active sessions.</Text>
            )}
            {data.sessions.map((session) => (
              <Box key={session._id}>
                <Text fontWeight="semibold" overflowWrap="anywhere">
                  {session.userAgent || 'Unknown browser'}
                </Text>
                <Text fontSize="sm" color={text.secondary}>
                  Started {formatAccountDate(session.createdAt)} · Expires{' '}
                  {formatAccountDate(session.expiresAt)}
                </Text>
              </Box>
            ))}
          </Stack>
          {data.accountStatus !== 'deleting' && (
            <AdminSupportActions user={data} />
          )}
          <AdminAccountState user={data} />
          <AdminAuditHistory userId={data._id} />
        </>
      )}
    </Stack>
  );
}
