import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { ArrowForwardIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { XNativeSelectIndicator } from '@muminbook/web/ui/forms/XNativeSelectIndicator';
import { Loader } from '@muminbook/web/ui/Loader';
import {
  XTable,
  type XTableColumn,
  type TableSortDirection,
} from '@muminbook/web/ui/table/XTable';
import { TablePagination } from '@muminbook/web/ui/table/TablePagination';
import { getAdminUsers, type AdminUser } from './adminUsers.service';

const accountDate = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeZone: 'UTC',
});
const accountTime = new Intl.DateTimeFormat(undefined, {
  timeStyle: 'short',
  timeZone: 'UTC',
});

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

function AccountTimestamp({ value }: { value?: string }) {
  const { text } = useSemanticColors();
  if (!value) return <Text color={text.secondary}>Unknown</Text>;
  return (
    <Text asChild whiteSpace="nowrap">
      <time dateTime={value}>
        <Text as="span" display="block" fontWeight="medium">
          {accountDate.format(new Date(value))}
        </Text>
        <Text as="span" display="block" fontSize="xs" color={text.secondary}>
          {accountTime.format(new Date(value))} UTC
        </Text>
      </time>
    </Text>
  );
}

export function AdminUsers() {
  const { surface, text, brand } = useSemanticColors();
  const [params, setParams] = useSearchParams();
  const scrollRef = useRef<HTMLDivElement>(null);
  const query = params.toString();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', query],
    queryFn: ({ signal }) => getAdminUsers(params, signal),
  });

  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [query]);

  function changeParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  function sortColumn(key: string, defaultDirection?: TableSortDirection) {
    const direction = params.get('direction');
    return {
      direction:
        params.get('sort') === key
          ? direction === 'asc'
            ? ('asc' as const)
            : ('desc' as const)
          : !params.has('sort')
            ? defaultDirection
            : undefined,
      onChange: (direction: TableSortDirection) => {
        const next = new URLSearchParams(params);
        next.delete('page');
        next.set('sort', key);
        next.set('direction', direction);
        setParams(next);
      },
    };
  }

  function searchColumn(
    field: string,
    inputLabel: string,
    inputType: 'text' | 'date' = 'text'
  ) {
    const active = (params.get('searchField') ?? 'account') === field;
    return {
      value: active ? (params.get('search') ?? '') : '',
      inputLabel,
      inputType,
      maxLength: 120,
      onChange: (value: string) => {
        const next = new URLSearchParams(params);
        next.delete('page');
        next.delete('search');
        next.delete('searchField');
        if (value) {
          next.set('search', value);
          if (field !== 'account') next.set('searchField', field);
        }
        setParams(next);
      },
    };
  }

  const columns: XTableColumn<AdminUser>[] = [
    {
      id: 'account',
      label: 'Account',
      width: '32%',
      sort: sortColumn('name'),
      search: {
        ...searchColumn('account', 'Search by name, email, or account ID'),
        placeholder: 'Name, email, or account ID',
      },
      render: (user) => {
        const name = `${user.firstname} ${user.lastname}`;
        return (
          <Flex align="center" gap={3} minW="12rem">
            <Avatar.Root
              size="sm"
              flexShrink={0}
              bg={surface.subtle}
              color={brand.primary}
            >
              <Avatar.Fallback name={name} />
            </Avatar.Root>
            <Box minW={0}>
              <Text
                asChild
                fontWeight="semibold"
                overflowWrap="anywhere"
                _after={{ content: '""', position: 'absolute', inset: 0 }}
              >
                <Link to={`${user._id}${query ? `?${query}` : ''}`}>
                  {name}
                  <ArrowForwardIcon
                    aria-hidden="true"
                    ms={2}
                    color={brand.primary}
                  />
                </Link>
              </Text>
              <Text
                fontSize="xs"
                color={text.secondary}
                overflowWrap="anywhere"
              >
                {user.email}
              </Text>
            </Box>
          </Flex>
        );
      },
    },
    {
      id: 'access',
      label: 'Access',
      sort: sortColumn('access'),
      search: {
        ...searchColumn(
          'access',
          'Search by role, verification, or account status'
        ),
        placeholder: 'Role, verification, or account status',
      },
      render: (user) => (
        <Flex gap={1} wrap="wrap">
          {user.roles.map((role) => (
            <Badge key={role} textTransform="capitalize" borderRadius="full">
              {role}
            </Badge>
          ))}
          <Badge
            colorPalette={user.verified ? 'green' : 'orange'}
            borderRadius="full"
          >
            {user.verified ? 'Verified' : 'Unverified'}
          </Badge>
          <Badge textTransform="capitalize" borderRadius="full">
            {user.accountStatus}
          </Badge>
        </Flex>
      ),
    },
    {
      id: 'createdAt',
      label: 'Signed up',
      sort: sortColumn('createdAt', 'desc'),
      search: searchColumn('createdAt', 'Search signed-up date in UTC', 'date'),
      render: ({ createdAt }) => <AccountTimestamp value={createdAt} />,
    },
    {
      id: 'lastSignInAt',
      label: 'Last sign-in',
      sort: sortColumn('lastSignInAt'),
      search: searchColumn(
        'lastSignInAt',
        'Search last sign-in date in UTC',
        'date'
      ),
      render: ({ lastSignInAt }) => <AccountTimestamp value={lastSignInAt} />,
    },
    {
      id: 'accountStatusChangedAt',
      label: 'Status since',
      sort: sortColumn('accountStatusChangedAt'),
      search: searchColumn(
        'accountStatusChangedAt',
        'Search status date in UTC',
        'date'
      ),
      render: ({ accountStatusChangedAt }) => (
        <AccountTimestamp value={accountStatusChangedAt} />
      ),
    },
  ];

  return (
    <Stack
      as="main"
      aria-label="Users"
      h="full"
      minH={0}
      minW={0}
      gap={{ base: 3, md: 5 }}
      maxW="76rem"
      mx="auto"
    >
      <Flex justify="space-between" align="center" gap={3} flexShrink={0}>
        <Heading as="h1" size="2xl">
          Users
        </Heading>
        <Button asChild size="sm" variant="outline">
          <Link to="/admin/invitations">
            Invitations <ArrowForwardIcon aria-hidden="true" />
          </Link>
        </Button>
      </Flex>
      <XTable
        flex="1"
        scrollRef={scrollRef}
        scrollLabel="Users table scroll area"
        tableProps={{
          'aria-label': 'Users',
          minW: '45rem',
          'aria-busy': isPending,
        }}
        columns={columns}
        rows={data?.users ?? []}
        rowKey={(user) => user._id}
        rowProps={() => ({ position: 'relative', 'data-interactive': '' })}
        header={
          <SimpleGrid
            columns={{ base: 2, sm: 3 }}
            gap={2}
            aria-label="Account filters"
            role="group"
          >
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
                <XNativeSelectIndicator />
              </NativeSelect.Root>
            ))}
          </SimpleGrid>
        }
        footer={
          data &&
          (data.page > 1 || data.hasNextPage) && (
            <TablePagination
              page={data.page}
              hasNextPage={data.hasNextPage}
              onPageChange={(page) => changeParam('page', String(page))}
            />
          )
        }
        emptyContent={
          isPending ? (
            <Flex minH="32">
              <Loader role="status" aria-label="Loading users" />
            </Flex>
          ) : isError ? (
            <Alert.Root status="error" justifyContent="center">
              <Alert.Indicator />
              <Alert.Title>Couldn’t load users.</Alert.Title>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void refetch()}
              >
                Try again
              </Button>
            </Alert.Root>
          ) : (
            <Text color={text.secondary} p={5} textAlign="center">
              No accounts match your search.
            </Text>
          )
        }
      />
    </Stack>
  );
}
