import { Box, Flex, Grid, Heading, Link, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { analyticsApps, type AppAnalyticsSummary } from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

const formatNumber = new Intl.NumberFormat();
const formatChange = new Intl.NumberFormat(undefined, {
  signDisplay: 'exceptZero',
});
const formatWeek = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function SuperBoardAnalytics() {
  const { border, brand, surface, text } = useSemanticColors();
  const { data, isPending, refetch } = useQuery({
    queryKey: ['admin', 'superboard', 'analytics'],
    queryFn: ({ signal }) =>
      API.get<AppAnalyticsSummary>('/admin/superboard/analytics', { signal }),
    retry: false,
  });

  if (isPending) {
    return (
      <Flex flex="1">
        <Loader role="status" aria-label="Loading analytics" />
      </Flex>
    );
  }
  if (!data) {
    return (
      <Flex flex="1">
        <SomethingWentWrong onRetry={() => void refetch()} />
      </Flex>
    );
  }

  const { accounts, registrations, appUsage } = data;
  const unverified = accounts.total - accounts.verified;
  const verificationPercent = accounts.total
    ? (accounts.verified / accounts.total) * 100
    : 0;
  const maxRegistrations = Math.max(
    1,
    ...registrations.map(({ count }) => count)
  );
  const apps = Object.entries(appUsage)
    .map(([app, count]) => ({
      name: analyticsApps[app as keyof typeof analyticsApps],
      count,
    }))
    .filter(({ name }) => Boolean(name))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const maxUsage = apps[0]?.count ?? 0;
  const accountMetrics = [
    {
      label: 'Registered accounts',
      value: accounts.total,
      detail: 'All current accounts',
    },
    {
      label: 'New accounts · Last 30 days',
      value: accounts.createdLast30Days,
      detail: `${formatChange.format(accounts.createdLast30Days - accounts.createdPrevious30Days)} vs. previous 30 days`,
    },
    {
      label: 'Signed in',
      value: accounts.signedInLast30Days,
      detail: 'Last 30 days',
    },
  ];
  const card = {
    bg: surface.content,
    borderColor: border.default,
    borderWidth: '1px',
    borderRadius: 'lg',
    p: { base: 4, md: 5 },
  };

  return (
    <Stack as="section" aria-label="Analytics" gap={5} pb={5}>
      <Heading as="h2" size="xl">
        Account overview
      </Heading>
      <Grid
        as="dl"
        templateColumns={{ base: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }}
        gap={3}
      >
        {accountMetrics.map(({ label, value, detail }) => (
          <Stack key={label} {...card} gap={1}>
            <Text as="dt" fontWeight="medium">
              {label}
            </Text>
            <Heading as="dd" size="2xl" fontVariantNumeric="tabular-nums">
              {formatNumber.format(value)}
            </Heading>
            <Text fontSize="sm" color={text.secondary}>
              {detail}
            </Text>
          </Stack>
        ))}
      </Grid>

      <Grid
        templateColumns={{ base: '1fr', xl: 'minmax(0, 2fr) minmax(0, 1fr)' }}
        gap={4}
      >
        <Stack
          {...card}
          as="section"
          aria-label="Registrations by week"
          gap={4}
        >
          <Stack gap={1}>
            <Heading size="md">Registrations by week</Heading>
            <Text color={text.secondary} fontSize="sm">
              Last 8 weeks · Current week in progress
            </Text>
          </Stack>
          <Grid
            as="ol"
            listStyleType="none"
            templateColumns="repeat(8, minmax(0, 1fr))"
            gap={{ base: 1, sm: 2 }}
          >
            {registrations.map(({ weekOf, count }, index) => (
              <Stack as="li" key={weekOf} textAlign="center" gap={2} minW={0}>
                <Text fontSize="xs" fontVariantNumeric="tabular-nums">
                  {formatNumber.format(count)}
                </Text>
                <Flex
                  h="24"
                  bg={surface.subtle}
                  align="end"
                  borderRadius="sm"
                  overflow="hidden"
                  aria-hidden="true"
                >
                  <Box
                    w="full"
                    h={`${(count / maxRegistrations) * 100}%`}
                    bg={brand.solid}
                    opacity={index === registrations.length - 1 ? 0.55 : 1}
                  />
                </Flex>
                <Text asChild fontSize="xs" color={text.secondary}>
                  <time dateTime={weekOf}>
                    {formatWeek.format(new Date(weekOf))}
                  </time>
                </Text>
              </Stack>
            ))}
          </Grid>
        </Stack>

        <Stack {...card} as="section" aria-label="Email verification" gap={4}>
          <Heading size="md">Email verification</Heading>
          <Box
            bg={surface.subtle}
            h={2.5}
            borderRadius="full"
            overflow="hidden"
            aria-hidden="true"
          >
            <Box bg={brand.solid} h="full" w={`${verificationPercent}%`} />
          </Box>
          <Stack gap={2}>
            <Flex justify="space-between" gap={2}>
              <Text>Verified</Text>
              <Text>{formatNumber.format(accounts.verified)}</Text>
            </Flex>
            <Flex justify="space-between" gap={2}>
              <Text>Unverified</Text>
              <Text>{formatNumber.format(unverified)}</Text>
            </Flex>
          </Stack>
          <Link asChild color={brand.primary} alignSelf="start">
            <RouterLink to="/admin/users">View users</RouterLink>
          </Link>
        </Stack>
      </Grid>

      <Stack {...card} as="section" aria-label="App usage" gap={4}>
        <Stack gap={1}>
          <Heading size="md">Unique accounts by app</Heading>
          <Text color={text.secondary} fontSize="sm">
            Last 30 days · Each account counts once per app
          </Text>
        </Stack>
        {maxUsage === 0 && (
          <Text fontSize="sm" color={text.secondary}>
            No app opens recorded yet.
          </Text>
        )}
        <Stack as="ul" listStyleType="none" gap={3}>
          {apps.map(({ name, count }) => (
            <Grid
              as="li"
              key={name}
              templateColumns="minmax(4.5rem, auto) 1fr minmax(3ch, auto)"
              alignItems="center"
              gap={3}
            >
              <Text fontSize="sm">{name}</Text>
              <Box
                bg={surface.subtle}
                h={2}
                borderRadius="full"
                overflow="hidden"
                aria-hidden="true"
              >
                <Box
                  bg={brand.solid}
                  h="full"
                  w={maxUsage ? `${(count / maxUsage) * 100}%` : 0}
                />
              </Box>
              <Text
                fontSize="sm"
                textAlign="end"
                fontVariantNumeric="tabular-nums"
              >
                {formatNumber.format(count)}
              </Text>
            </Grid>
          ))}
        </Stack>
      </Stack>
    </Stack>
  );
}
