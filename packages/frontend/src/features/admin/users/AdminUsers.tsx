import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Input,
  NativeSelect,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { formatAccountDate, getAdminUsers } from './adminUsers.service';

const accountTime = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

const filters = [
  {
    key: 'role',
    label: 'Role',
    options: [
      ['admin', 'Admin'],
      ['user', 'User'],
    ],
  },
  {
    key: 'verification',
    label: 'Email verification',
    options: [
      ['verified', 'Verified'],
      ['unverified', 'Unverified'],
    ],
  },
  {
    key: 'status',
    label: 'Account status',
    options: [
      ['active', 'Active'],
      ['suspended', 'Suspended'],
      ['deactivated', 'Deactivated'],
      ['deleting', 'Deleting'],
    ],
  },
];

export function AdminUsers() {
  const { surface, border, text, state, brand } = useSemanticColors();
  const [params, setParams] = useSearchParams();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', params.toString()],
    queryFn: ({ signal }) => getAdminUsers(params, signal),
  });

  function changeParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return (
    <Stack as="main" aria-label="Users" gap={5} maxW="76rem" mx="auto">
      <Flex justify="space-between" align="start" gap={3} wrap="wrap">
        <Box>
          <Heading as="h1" size="2xl">
            Users
          </Heading>
          <Text mt={1} color={text.secondary}>
            Find accounts and review account access.
          </Text>
        </Box>
        <Button asChild size="sm" variant="outline">
          <Link to="/admin/invitations">Invitations</Link>
        </Button>
      </Flex>
      <Stack
        gap={0}
        bg={surface.elevated}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
        overflow="hidden"
      >
        <Stack
          p={4}
          gap={3}
          borderBottomWidth="1px"
          borderColor={border.subtle}
        >
          <Flex asChild gap={2}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                changeParam(
                  'search',
                  String(
                    new FormData(event.currentTarget).get('search') ?? ''
                  ).trim()
                );
              }}
            >
              <Input
                key={params.get('search')}
                name="search"
                aria-label="Search by name, email, or account ID"
                placeholder="Search by name, email, or account ID"
                defaultValue={params.get('search') ?? ''}
                maxLength={120}
                minW={0}
              />
              <Button type="submit" flexShrink={0}>
                Search
              </Button>
            </form>
          </Flex>
          <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2}>
            {filters.map(({ key, label, options }) => (
              <NativeSelect.Root key={key} size="sm">
                <NativeSelect.Field
                  aria-label={label}
                  value={params.get(key) ?? ''}
                  onChange={(event) => changeParam(key, event.target.value)}
                >
                  <option value="">{label}</option>
                  {options.map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            ))}
          </SimpleGrid>
        </Stack>
        {isPending && (
          <Stack p={4} aria-label="Loading users">
            <Skeleton height="12" />
            <Skeleton height="12" />
            <Skeleton height="12" />
          </Stack>
        )}
        {isError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>Couldn’t load users.</Alert.Title>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              Try again
            </Button>
          </Alert.Root>
        )}
        {data?.users.length === 0 && (
          <Text color={text.secondary} p={5}>
            No accounts match your search.
          </Text>
        )}
        {data?.users.map((user) => {
          const name = `${user.firstname} ${user.lastname}`;
          const timestamps = [
            { label: 'Signed up', value: user.createdAt },
            { label: 'Last sign-in', value: user.lastSignInAt },
            { label: 'Status since', value: user.accountStatusChangedAt },
          ];
          return (
            <Box
              key={user._id}
              asChild
              display="grid"
              gridTemplateColumns={{
                base: 'minmax(0, 1fr)',
                lg: 'minmax(0, 2fr) minmax(0, 3fr)',
              }}
              gap={{ base: 3, lg: 6 }}
              alignItems="center"
              py={4}
              px={4}
              borderBottomWidth="1px"
              borderColor={border.subtle}
              _hover={{ bg: state.hoverSurface }}
            >
              <Link to={`${user._id}${params.size ? `?${params}` : ''}`}>
                <Flex gap={3} align="center" minW={0}>
                  <Avatar.Root
                    size="md"
                    flexShrink={0}
                    bg={surface.subtle}
                    color={brand.primary}
                  >
                    <Avatar.Fallback name={name} />
                  </Avatar.Root>
                  <Box minW={0}>
                    <Text fontWeight="semibold" overflowWrap="anywhere">
                      {name}
                    </Text>
                    <Text
                      fontSize="sm"
                      color={text.secondary}
                      overflowWrap="anywhere"
                    >
                      {user.email}
                    </Text>
                    <Flex gap={1} mt={1} wrap="wrap">
                      {user.roles.map((role) => (
                        <Badge key={role} textTransform="capitalize">
                          {role}
                        </Badge>
                      ))}
                      <Badge colorPalette={user.verified ? 'green' : 'orange'}>
                        {user.verified ? 'Verified' : 'Unverified'}
                      </Badge>
                      <Badge textTransform="capitalize">
                        {user.accountStatus}
                      </Badge>
                    </Flex>
                  </Box>
                </Flex>
                <SimpleGrid
                  as="dl"
                  aria-label="Account timestamps"
                  columns={3}
                  gap={{ base: 2, lg: 4 }}
                  minW={0}
                  borderTopWidth={{ base: '1px', lg: '0' }}
                  borderInlineStartWidth={{ base: '0', lg: '1px' }}
                  borderColor={border.light}
                  pt={{ base: 3, lg: 0 }}
                  ps={{ lg: 5 }}
                >
                  {timestamps.map(({ label, value }) => (
                    <Box as="div" key={label} minW={0}>
                      <Text as="dt" fontSize="xs" color={text.secondary} mb={1}>
                        {label}
                      </Text>
                      <Box as="dd" m={0}>
                        {value ? (
                          <chakra.time dateTime={value} display="block">
                            <Text
                              as="span"
                              display="block"
                              fontSize="sm"
                              fontWeight="semibold"
                              lineHeight="shorter"
                            >
                              {formatAccountDate(value)}
                            </Text>
                            <Text
                              as="span"
                              display="block"
                              fontSize="xs"
                              color={text.secondary}
                              mt={1}
                            >
                              {accountTime.format(new Date(value))}
                            </Text>
                          </chakra.time>
                        ) : (
                          <Text fontSize="sm" color={text.secondary}>
                            Unknown
                          </Text>
                        )}
                      </Box>
                    </Box>
                  ))}
                </SimpleGrid>
              </Link>
            </Box>
          );
        })}
        {data && (data.page > 1 || data.hasNextPage) && (
          <Flex p={3} justify="space-between" align="center">
            <Button
              size="sm"
              variant="outline"
              disabled={data.page <= 1}
              onClick={() => changeParam('page', String(data.page - 1))}
            >
              Previous
            </Button>
            <Text fontSize="sm">Page {data.page}</Text>
            <Button
              size="sm"
              variant="outline"
              disabled={!data.hasNextPage}
              onClick={() => changeParam('page', String(data.page + 1))}
            >
              Next
            </Button>
          </Flex>
        )}
      </Stack>
    </Stack>
  );
}
