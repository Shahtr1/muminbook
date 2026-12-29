import { Tooltip } from '@muminbook/web/ui/tooltip';
import {
  Alert,
  Badge,
  Button,
  Field,
  Flex,
  Heading,
  Link,
  NativeSelect,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
  sadaPerformanceOperations,
  sadaPerformanceProfiles,
  suhufPlaybackPerformanceOperations,
  type SadaPerformanceMetric,
  type SadaPerformanceProfile,
  type SadaPerformanceResponse,
} from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XTable, type XTableColumn } from '@muminbook/web/ui/table/XTable';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { DashboardPanel } from '../components/DashboardPanel';

const repository = 'https://github.com/Shahtr1/muminbook';
const profiles: Record<SadaPerformanceProfile, string> = {
  desktop: 'Desktop',
  mobile: 'Mobile (4× CPU throttling)',
};
const playbackBenchmarks = {
  sada: {
    app: 'Sada',
    operations: sadaPerformanceOperations,
    defaultOperation: 'queueOpenDuringPlayback',
  },
  'suhuf-playback': {
    app: 'Suhuf',
    operations: suhufPlaybackPerformanceOperations,
    defaultOperation: 'railSelect',
  },
} satisfies Record<
  string,
  {
    app: string;
    operations: Readonly<Record<string, string>>;
    defaultOperation: string;
  }
>;

function timingColumns(
  operations: Readonly<Record<string, string>>
): XTableColumn<SadaPerformanceMetric<string>>[] {
  return [
    {
      id: 'operation',
      label: 'Operation',
      render: ({ operation }) => operations[operation] ?? operation,
    },
    {
      id: 'median',
      label: 'Median (ms)',
      align: 'end',
      render: ({ medianMs }) => medianMs,
    },
    {
      id: 'max',
      label: 'Slowest (ms)',
      align: 'end',
      render: ({ maxMs }) => maxMs,
    },
    {
      id: 'samples',
      label: 'Samples',
      align: 'end',
      render: ({ samples }) => samples,
    },
  ];
}
const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function PlaybackPerformance({
  benchmark,
}: {
  benchmark: keyof typeof playbackBenchmarks;
}) {
  const { app, operations, defaultOperation } = playbackBenchmarks[benchmark];
  const { text } = useSemanticColors();
  const [profile, setProfile] = useState<SadaPerformanceProfile>('desktop');
  const [operation, setOperation] = useState<string>(defaultOperation);
  const { data, dataUpdatedAt, isError, isPending, isFetching, refetch } =
    useQuery({
      queryKey: ['admin', 'superboard', 'performance', benchmark],
      queryFn: ({ signal }) =>
        API.get<SadaPerformanceResponse<string>>(
          `/admin/superboard/performance/${benchmark}`,
          {
            signal,
          }
        ),
      retry: false,
    });

  if (isPending || !data) {
    return (
      <Flex flex="1">
        {isPending ? (
          <Loader role="status" aria-label={`Loading ${app} performance`} />
        ) : (
          <SomethingWentWrong onRetry={() => void refetch()} />
        )}
      </Flex>
    );
  }

  const latest = data.runs[0];
  const rows =
    latest?.profiles.find(({ name }) => name === profile)?.metrics ?? [];
  const trend = data.runs
    .flatMap((run) => {
      const metric = run.profiles
        .find(({ name }) => name === profile)
        ?.metrics.find((metric) => metric.operation === operation);
      return run.status === 'passed' && metric ? [{ run, metric }] : [];
    })
    .slice(0, 8);
  const stale =
    latest &&
    dataUpdatedAt - Date.parse(latest.measuredAt) > 9 * 24 * 60 * 60_000;

  return (
    <Stack as="section" aria-label={`${app} performance`} gap={5} pb={5}>
      <Flex
        justify="space-between"
        align={{ base: 'start', sm: 'center' }}
        gap={3}
        wrap="wrap"
      >
        <Stack gap={1}>
          <Heading as="h2" size="xl">
            {app} playback performance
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
          <Text>No {app} benchmark runs have been published yet.</Text>
          <Link
            href={repository + '/actions/workflows/frontend-performance.yml'}
            target="_blank"
            rel="noreferrer"
          >
            Open benchmark workflow
          </Link>
        </DashboardPanel>
      ) : (
        <>
          <DashboardPanel gap={4}>
            <Flex
              align={{ base: 'start', md: 'center' }}
              justify="space-between"
              gap={4}
              wrap="wrap"
            >
              <Stack gap={2}>
                <Flex align="center" gap={2}>
                  <Heading size="md">Latest benchmark</Heading>
                  <Badge
                    colorPalette={latest.status === 'passed' ? 'green' : 'red'}
                  >
                    {latest.status === 'passed' ? 'Passed' : 'Failed'}
                  </Badge>
                </Flex>
                <Flex gap={2} wrap="wrap" fontSize="sm">
                  <time dateTime={latest.measuredAt}>
                    {dateTime.format(new Date(latest.measuredAt))}
                  </time>
                  <Tooltip content={latest.commit}>
                    <code>{latest.commit.slice(0, 7)}</code>
                  </Tooltip>
                  <Link
                    href={
                      repository +
                      '/actions/runs/' +
                      latest.runId +
                      '/attempts/' +
                      latest.attempt
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    View GitHub run
                  </Link>
                </Flex>
              </Stack>
              <Field.Root w={{ base: 'full', md: '16rem' }}>
                <Field.Label>Browser profile</Field.Label>
                <NativeSelect.Root size="sm">
                  <NativeSelect.Field
                    value={profile}
                    onChange={(event) =>
                      setProfile(
                        event.currentTarget.value as SadaPerformanceProfile
                      )
                    }
                  >
                    {sadaPerformanceProfiles.map((name) => (
                      <option key={name} value={name}>
                        {profiles[name]}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
            </Flex>
          </DashboardPanel>
          <XTable
            tableProps={{
              'aria-label': `Latest ${app} timings`,
              minW: '30rem',
            }}
            scrollLabel={`Scroll ${app} benchmark table`}
            header={<Heading size="md">Latest run by operation</Heading>}
            columns={timingColumns(operations)}
            rows={rows}
            rowKey={({ operation }) => operation}
            emptyContent={
              <Text p={4}>
                The latest run has no measurements for this profile.
              </Text>
            }
          />
          <DashboardPanel
            as="section"
            aria-label={`Recent ${app} timings`}
            gap={3}
          >
            <Flex gap={3} justify="space-between" wrap="wrap">
              <Heading size="md">Median over recent runs</Heading>
              <Field.Root w={{ base: 'full', md: '16rem' }}>
                <Field.Label>Trend operation</Field.Label>
                <NativeSelect.Root size="sm">
                  <NativeSelect.Field
                    value={operation}
                    onChange={(event) =>
                      setOperation(event.currentTarget.value)
                    }
                  >
                    {Object.entries(operations).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field.Root>
            </Flex>
            {trend.length ? (
              <Stack as="ul" listStyle="none" m={0} p={0} gap={2}>
                {trend.map(({ run, metric }) => (
                  <Flex as="li" key={run.runId} gap={3} justify="space-between">
                    <time dateTime={run.measuredAt}>
                      {dateTime.format(new Date(run.measuredAt))}
                    </time>
                    <Text fontVariantNumeric="tabular-nums">
                      {metric.medianMs} ms
                    </Text>
                  </Flex>
                ))}
              </Stack>
            ) : (
              <Text color={text.secondary}>
                No passing measurements for this selection.
              </Text>
            )}
          </DashboardPanel>
        </>
      )}
    </Stack>
  );
}
