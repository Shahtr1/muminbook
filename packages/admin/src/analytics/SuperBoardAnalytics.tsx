import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  Stack,
  Text,
  useToken,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { analyticsApps, type AppAnalyticsSummary } from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { DashboardPanel } from '../components/DashboardPanel';

const formatNumber = new Intl.NumberFormat();
const formatChange = new Intl.NumberFormat(undefined, {
  signDisplay: 'exceptZero',
});
const formatWeek = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const formatMonth = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  timeZone: 'UTC',
});

export function SuperBoardAnalytics() {
  const { border, brand, surface, text } = useSemanticColors();
  const [chartLine] = useToken('colors', [border.default]);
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
      label: 'New accounts',
      value: accounts.createdLast30Days,
      detail: `Last 30 days · ${formatChange.format(accounts.createdLast30Days - accounts.createdPrevious30Days)} vs. prior period`,
    },
    {
      label: 'Signed in',
      value: accounts.signedInLast30Days,
      detail: 'Last 30 days',
    },
  ];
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
          <DashboardPanel
            key={label}
            display="grid"
            gridTemplateColumns={{ base: '1fr auto', sm: '1fr' }}
            gridTemplateAreas={{
              base: '"label value" "detail value"',
              sm: '"label" "value" "detail"',
            }}
            alignItems="center"
            gap={1}
          >
            <Text as="dt" gridArea="label" fontSize="sm" fontWeight="semibold">
              {label}
            </Text>
            <Heading
              as="dd"
              gridArea="value"
              size={{ base: 'xl', md: '2xl' }}
              fontVariantNumeric="tabular-nums"
            >
              {formatNumber.format(value)}
            </Heading>
            <Text
              as="dd"
              gridArea="detail"
              fontSize="xs"
              color={text.secondary}
            >
              {detail}
            </Text>
          </DashboardPanel>
        ))}
      </Grid>

      <Grid
        templateColumns={{ base: '1fr', xl: 'minmax(0, 2fr) minmax(0, 1fr)' }}
        gap={4}
      >
        <DashboardPanel as="section" aria-label="Registrations by week" gap={4}>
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
                  align="end"
                  justify="center"
                  borderBottomWidth="1px"
                  borderColor={border.default}
                  backgroundImage={`linear-gradient(to bottom, ${chartLine} 1px, transparent 1px)`}
                  backgroundSize="100% 25%"
                  aria-hidden="true"
                >
                  <Box
                    w="70%"
                    maxW="2.75rem"
                    h={`${(count / maxRegistrations) * 100}%`}
                    bg={brand.solid}
                    borderTopRadius="sm"
                    opacity={index === registrations.length - 1 ? 0.55 : 1}
                  />
                </Flex>
                <Text asChild fontSize="xs" color={text.secondary}>
                  <time dateTime={weekOf}>
                    <Box as="span" display={{ base: 'none', sm: 'inline' }}>
                      {formatWeek.format(new Date(weekOf))}
                    </Box>
                    <Box as="span" display={{ base: 'block', sm: 'none' }}>
                      {formatMonth.format(new Date(weekOf))}
                      <br />
                      {formatNumber.format(Number(weekOf.slice(-2)))}
                    </Box>
                  </time>
                </Text>
              </Stack>
            ))}
          </Grid>
        </DashboardPanel>

        <DashboardPanel as="section" aria-label="Email verification" gap={4}>
          <Heading size="md">Email verification</Heading>
          {accounts.total > 0 && (
            <Flex align="baseline" gap={2}>
              <Text
                textStyle="2xl"
                fontWeight="semibold"
                fontVariantNumeric="tabular-nums"
              >
                {formatNumber.format(Math.round(verificationPercent))}%
              </Text>
              <Text fontSize="sm" color={text.secondary}>
                verified
              </Text>
            </Flex>
          )}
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
        </DashboardPanel>
      </Grid>

      <DashboardPanel as="section" aria-label="App usage" gap={4}>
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
                  borderRadius="full"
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
      </DashboardPanel>
    </Stack>
  );
}
