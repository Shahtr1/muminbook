import {
  Alert,
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Grid,
  Heading,
  Link,
  NativeSelect,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  suhufPerformanceOperations,
  type SuhufPerformanceOperation,
  type SuhufPerformanceResponse,
  type SuhufPerformanceRun,
} from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { DashboardPanel } from '../components/DashboardPanel';

const labels: Record<SuhufPerformanceOperation, string> = {
  'workspace-open': 'Open workspace',
  'quran-initial': 'Load first Quran page',
  'quran-next': 'Load next Quran page',
  'quran-ayah-jump': 'Jump to ayah',
  'workspace-save': 'Save reading position',
  'workspace-readback': 'Read saved position',
};

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const limitMs = 9 * 24 * 60 * 60_000;
const workflowUrl =
  'https://github.com/Shahtr1/muminbook/actions/workflows/backend-performance.yml';

function LatencyTrend({
  runs,
  readers,
  operation,
  onOperationChange,
}: {
  runs: SuhufPerformanceRun[];
  readers: number;
  operation: SuhufPerformanceOperation;
  onOperationChange: (operation: SuhufPerformanceOperation) => void;
}) {
  const { brand, surface, text } = useSemanticColors();
  const points = runs
    .filter(({ status }) => status === 'passed')
    .flatMap((run) => {
      const value = run.phases
        .find(({ concurrentReaders }) => concurrentReaders === readers)
        ?.metrics.find((metric) => metric.operation === operation)?.p95Ms;
      return value == null ? [] : [{ run, value }];
    })
    .slice(0, 8)
    .reverse();
  const max = Math.max(1, ...points.map(({ value }) => value));

  return (
    <DashboardPanel as="section" aria-label="p95 trend" gap={4}>
      <Flex
        justify="space-between"
        align={{ base: 'stretch', md: 'center' }}
        direction={{ base: 'column', md: 'row' }}
        gap={3}
      >
        <Stack gap={1}>
          <Heading size="md">p95 over recent runs</Heading>
          <Text color={text.secondary} fontSize="sm">
            The time within which 95% of successful requests finished.
          </Text>
        </Stack>
        <Field.Root w={{ base: 'full', md: '16rem' }}>
          <Field.Label>Trend operation</Field.Label>
          <NativeSelect.Root size="sm">
            <NativeSelect.Field
              value={operation}
              onChange={(event) =>
                onOperationChange(
                  event.currentTarget.value as SuhufPerformanceOperation
                )
              }
            >
              {suhufPerformanceOperations.map((key) => (
                <option key={key} value={key}>
                  {labels[key]}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root>
      </Flex>
      {points.length === 0 ? (
        <Text color={text.secondary}>
          No passing measurements for this selection.
        </Text>
      ) : (
        <Stack as="ol" listStyle="none" m={0} p={0} gap={3}>
          {points.map(({ run, value }, index) => (
            <Grid
              as="li"
              key={run.runId}
              templateColumns="6rem minmax(0, 1fr) auto"
              gap={3}
              alignItems="center"
            >
              <Text
                asChild
                fontSize="sm"
                color={text.secondary}
                title={dateTime.format(new Date(run.measuredAt))}
              >
                <time dateTime={run.measuredAt}>
                  {date.format(new Date(run.measuredAt))}
                </time>
              </Text>
              <Box
                aria-hidden="true"
                h="2.5"
                bg={surface.subtle}
                borderRadius="full"
                overflow="hidden"
              >
                <Box
                  h="full"
                  bg={brand.solid}
                  opacity={index === points.length - 1 ? 1 : 0.6}
                  borderRadius="full"
                  w={`${(value / max) * 100}%`}
                />
              </Box>
              <Text
                minW="4.5rem"
                textAlign="end"
                fontSize="sm"
                fontWeight={index === points.length - 1 ? 'semibold' : 'medium'}
                fontVariantNumeric="tabular-nums"
              >
                {value} ms
              </Text>
            </Grid>
          ))}
        </Stack>
      )}
    </DashboardPanel>
  );
}

export function SuhufPerformance() {
  const { border, brand, surface, text } = useSemanticColors();
  const [readers, setReaders] = useState(4);
  const [operation, setOperation] =
    useState<SuhufPerformanceOperation>('workspace-save');
  const { data, dataUpdatedAt, isPending, isError, isFetching, refetch } =
    useQuery({
      queryKey: ['admin', 'superboard', 'performance'],
      queryFn: ({ signal }) =>
        API.get<SuhufPerformanceResponse>('/admin/superboard/performance', {
          signal,
        }),
      retry: false,
    });

  if (isPending) {
    return (
      <Flex flex="1">
        <Loader role="status" aria-label="Loading performance" />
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

  const latest = data.runs[0];
  const rows = latest?.phases.find(
    (phase) => phase.concurrentReaders === readers
  )?.metrics;
  const stale =
    latest && dataUpdatedAt - Date.parse(latest.measuredAt) > limitMs;
  const totals = rows?.reduce(
    (sum, row) => ({
      requests: sum.requests + row.requests,
      failed: sum.failed + row.failed,
      throttled: sum.throttled + row.throttled,
    }),
    { requests: 0, failed: 0, throttled: 0 }
  );

  return (
    <Stack as="section" aria-label="Performance" gap={5} pb={5}>
      <Flex
        justify="space-between"
        align={{ base: 'start', sm: 'center' }}
        gap={3}
        wrap="wrap"
      >
        <Stack gap={1}>
          <Heading as="h2" size="xl">
            Suhuf API performance
          </Heading>
          <Text color={text.secondary}>
            GitHub Actions · main · Lab benchmark
          </Text>
        </Stack>
        <Button
          size="sm"
          variant="outline"
          loading={isFetching}
          onClick={() => void refetch()}
        >
          Refresh results
        </Button>
      </Flex>
      {(data.sourceUnavailable || isError || stale) && (
        <Alert.Root status="warning" role="alert">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {data.sourceUnavailable || isError
                ? 'Could not refresh reports'
                : 'Latest report is over nine days old'}
            </Alert.Title>
          </Alert.Content>
        </Alert.Root>
      )}
      {!latest ? (
        <DashboardPanel gap={2} align="start">
          <Text>No benchmark runs have been published yet.</Text>
          <Link href={workflowUrl} target="_blank" rel="noreferrer">
            Open benchmark workflow
          </Link>
        </DashboardPanel>
      ) : (
        <>
          <DashboardPanel gap={5}>
            <Flex
              align={{ base: 'start', md: 'center' }}
              justify="space-between"
              gap={4}
              wrap="wrap"
            >
              <Stack gap={1}>
                <Flex align="center" gap={2} wrap="wrap">
                  <Heading size="md">Latest benchmark</Heading>
                  <Badge
                    variant="subtle"
                    borderRadius="full"
                    px={2}
                    colorPalette={latest.status === 'passed' ? 'green' : 'red'}
                  >
                    {latest.status === 'passed' ? 'Passed' : 'Failed'}
                  </Badge>
                </Flex>
                <Flex
                  align="center"
                  gap={2}
                  wrap="wrap"
                  color={text.secondary}
                  fontSize="sm"
                >
                  <Text asChild>
                    <time dateTime={latest.measuredAt}>
                      {dateTime.format(new Date(latest.measuredAt))}
                    </time>
                  </Text>
                  <Text
                    as="code"
                    fontSize="xs"
                    bg={surface.subtle}
                    px={2}
                    py={0.5}
                    borderRadius="sm"
                    title={latest.commit}
                  >
                    {latest.commit.slice(0, 7)}
                  </Text>
                  <Link
                    color={brand.primary}
                    href={`https://github.com/Shahtr1/muminbook/actions/runs/${latest.runId}/attempts/${latest.attempt}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View GitHub run
                  </Link>
                </Flex>
              </Stack>
              <Field.Root w={{ base: 'full', md: '10rem' }}>
                <Field.Label>Concurrent readers</Field.Label>
                <NativeSelect.Root size="sm">
                  <NativeSelect.Field
                    value={readers}
                    onChange={(event) =>
                      setReaders(Number(event.currentTarget.value))
                    }
                  >
                    {[1, 2, 4].map((count) => (
                      <option key={count} value={count}>
                        {count}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
            </Flex>
            {totals && (
              <Grid
                as="dl"
                templateColumns="repeat(3, minmax(0, 1fr))"
                gap={0}
                m={0}
                borderWidth="1px"
                borderColor={border.default}
                borderRadius="lg"
                bg={surface.subtle}
              >
                {(
                  [
                    ['Requests', totals.requests],
                    ['Failures', totals.failed],
                    ['Throttled', totals.throttled],
                  ] as const
                ).map(([label, count], index) => (
                  <Box
                    key={label}
                    borderInlineStartWidth={index ? '1px' : 0}
                    borderColor={border.default}
                    px={{ base: 2, md: 4 }}
                    py={3}
                  >
                    <Text as="dt" fontSize="xs" color={text.secondary}>
                      {label}
                    </Text>
                    <Text
                      as="dd"
                      textStyle="xl"
                      fontWeight="semibold"
                      fontVariantNumeric="tabular-nums"
                    >
                      {count}
                    </Text>
                  </Box>
                ))}
              </Grid>
            )}
          </DashboardPanel>
          <LatencyTrend
            runs={data.runs}
            readers={readers}
            operation={operation}
            onOperationChange={setOperation}
          />
          <DashboardPanel
            as="section"
            aria-label="Latest run"
            gap={0}
            p={0}
            overflow="hidden"
          >
            <Heading px={{ base: 4, md: 5 }} py={4} size="md">
              Latest run by operation
            </Heading>
            {rows ? (
              <Table.ScrollArea
                tabIndex={0}
                aria-label="Scroll benchmark table"
              >
                <Table.Root
                  aria-label="Latest benchmark operations"
                  size="sm"
                  variant="line"
                  minW="35rem"
                >
                  <Table.Header bg={surface.subtle}>
                    <Table.Row>
                      <Table.ColumnHeader>Operation</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">
                        Median (ms)
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end" color={brand.primary}>
                        p95 (ms)
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">
                        Requests
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">
                        Failures
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">
                        HTTP 429
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {rows.map(
                      ({
                        operation,
                        p50Ms,
                        p95Ms,
                        requests,
                        failed,
                        throttled,
                      }) => (
                        <Table.Row key={operation}>
                          <Table.Cell fontWeight="medium">
                            {labels[operation]}
                          </Table.Cell>
                          {[p50Ms, p95Ms, requests, failed, throttled].map(
                            (value, index) => (
                              <Table.Cell
                                key={index}
                                textAlign="end"
                                fontWeight={
                                  index === 1 ? 'semibold' : undefined
                                }
                                fontVariantNumeric="tabular-nums"
                              >
                                {value ?? '—'}
                              </Table.Cell>
                            )
                          )}
                        </Table.Row>
                      )
                    )}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            ) : (
              <Text color={text.secondary} px={4} pb={4}>
                The latest run has no measurements for this reader count.
              </Text>
            )}
          </DashboardPanel>
        </>
      )}
    </Stack>
  );
}
