import { Alert, Button, Heading, Stack, Text } from '@chakra-ui/react';
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';

type QuranSyncStatus = {
  configured: boolean;
  hasActiveEdition: boolean;
  lastCheckedAt: string | null;
  due: boolean;
  running: boolean;
  lastResult: 'updated' | 'current' | 'withdrawn' | 'failed' | null;
};

const statusQuery = queryOptions({
  queryKey: ['admin', 'quran-sync'],
  queryFn: ({ signal }) =>
    API.get<QuranSyncStatus>('/admin/quran-sync', { signal }),
  retry: false,
});

const resultMessage = {
  updated: 'Published the latest Quran dataset.',
  current: 'The Quran dataset is current.',
  withdrawn: 'Quran Foundation withdrew the synced edition.',
  failed: 'The sync failed. You can run it again.',
};

export function QuranSyncNotice() {
  const { data } = useQuery(statusQuery);
  if (!data?.due || data.running) return null;
  return (
    <Alert.Root status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>Quran sync is due</Alert.Title>
        <Button asChild alignSelf="start" variant="plain" size="sm" px={0}>
          <Link to="/admin/quran-sync">Open Quran sync</Link>
        </Button>
      </Alert.Content>
    </Alert.Root>
  );
}

export function AdminQuranSync() {
  const queryClient = useQueryClient();
  const status = useQuery({
    ...statusQuery,
    refetchInterval: ({ state }) => (state.data?.running ? 2_000 : false),
  });
  const sync = useMutation({
    mutationFn: () => API.post('/admin/quran-sync', {}),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: statusQuery.queryKey }),
  });

  if (status.isPending) return <Loader />;
  if (!status.data)
    return <SomethingWentWrong onRetry={() => void status.refetch()} />;

  const {
    lastCheckedAt,
    due,
    configured,
    running,
    hasActiveEdition,
    lastResult,
  } = status.data;
  return (
    <Stack as="main" aria-label="Quran sync" gap={4} maxW="48rem" mx="auto">
      <Heading as="h1" size="2xl">
        Quran sync
      </Heading>
      <Text>
        {lastCheckedAt
          ? `Last successful check was ${new Date(lastCheckedAt).toLocaleString()}.`
          : 'The first sync is due.'}
      </Text>
      <Text>
        Active edition{' '}
        {hasActiveEdition ? 'IndoPak Nastaleeq' : 'bundled Quran'}.
      </Text>
      {due && !running && (
        <Alert.Root status="warning">
          <Alert.Indicator />
          <Alert.Title>Quran sync is due</Alert.Title>
        </Alert.Root>
      )}
      {!configured && (
        <Text>
          Set QF_CLIENT_ID and QF_CLIENT_SECRET on the backend to enable manual
          sync.
        </Text>
      )}
      {sync.isError && <Text role="alert">{sync.error.message}</Text>}
      <Text role="status">
        {running
          ? 'Checking Quran Foundation…'
          : lastResult
            ? resultMessage[lastResult]
            : ''}
      </Text>
      <Button
        type="button"
        alignSelf="start"
        disabled={!configured || running}
        loading={sync.isPending}
        onClick={() => sync.mutate()}
      >
        Sync now
      </Button>
    </Stack>
  );
}
