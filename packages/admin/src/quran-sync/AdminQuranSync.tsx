import {
  Alert,
  Box,
  Button,
  Heading,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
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
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

type Operation = 'check' | 'sync';

type QuranSyncStatus = {
  configured: boolean;
  hasActiveEdition: boolean;
  lastCheckedAt: string | null;
  due: boolean;
  running: boolean;
  activeOperation: Operation | null;
  lastResult: keyof typeof resultMessage | null;
  verification: { ayat: number } | null;
};

const syncPath = '/admin/quran-sync';
const sahihPath = `${syncPath}/sahih`;
const recitationPath = `${syncPath}/recitations`;
type RecitationSyncStatus = {
  configured: boolean;
  syncedAt: string | null;
  count: number;
  checkedCount: number | null;
  due: boolean;
};
const recitationStatusQuery = queryOptions({
  queryKey: ['admin', 'quran-recitation-sync'],
  queryFn: ({ signal }) =>
    API.get<RecitationSyncStatus>(recitationPath, { signal }),
  retry: false,
});
const editionStatusQuery = (path: string) =>
  queryOptions({
    queryKey: ['admin', 'quran-sync', path],
    queryFn: ({ signal }) => API.get<QuranSyncStatus>(path, { signal }),
    retry: false,
  });

const resultMessage = {
  verified: { status: 'success', title: 'Dataset verified' },
  'withdrawal-ready': {
    status: 'warning',
    title: 'Quran Foundation withdrew the synced edition',
  },
  'check-failed': { status: 'error', title: 'The dataset check failed.' },
  updated: { status: 'success', title: 'Published the latest Quran dataset.' },
  current: { status: 'success', title: 'The Quran dataset is current.' },
  withdrawn: {
    status: 'info',
    title: 'The Quran is unavailable in the reader.',
  },
  failed: {
    status: 'error',
    title: 'The sync failed. Check the dataset again.',
  },
} as const;

const loadingText = {
  check: 'Checking dataset…',
  sync: 'Syncing dataset…',
} as const;

const syncDate = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const count = new Intl.NumberFormat();

export function QuranSyncNotice() {
  const { data } = useQuery(editionStatusQuery(syncPath));
  if (!data?.due || data.running) return null;
  return (
    <Alert.Root status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>Quran sync is due</Alert.Title>
        <Button asChild alignSelf="start" variant="plain" size="sm" px={0}>
          <Link to={syncPath}>Open Quran sync</Link>
        </Button>
      </Alert.Content>
    </Alert.Root>
  );
}

export function AdminQuranSync() {
  return (
    <Stack as="main" aria-label="Quran sync" gap={5} maxW="48rem" mx="auto">
      <Heading as="h1" size="2xl">
        Quran sync
      </Heading>
      <EditionSync path={syncPath} name="IndoPak Nastaleeq" />
      <EditionSync path={sahihPath} name="Saheeh International" />
      <RecitationSync />
    </Stack>
  );
}

function EditionSync({ path, name }: { path: string; name: string }) {
  const isSahih = path === sahihPath;
  const statusQuery = editionStatusQuery(path);
  const headingId = isSahih
    ? 'saheeh-international-dataset'
    : 'quran-foundation-dataset';
  const { border, surface, text } = useSemanticColors();
  const queryClient = useQueryClient();
  const status = useQuery({
    ...statusQuery,
    refetchInterval: ({ state }) => (state.data?.running ? 2_000 : false),
  });
  const run = useMutation({
    mutationFn: (operation: Operation) =>
      API.post(operation === 'check' ? `${path}/check` : path, {}),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: statusQuery.queryKey }),
  });

  if (status.isPending || !status.data) {
    return (
      <Box
        as="section"
        aria-label={name}
        minH="8rem"
        display="grid"
        placeItems="center"
      >
        {status.isPending ? (
          <Loader />
        ) : (
          <SomethingWentWrong onRetry={() => void status.refetch()} />
        )}
      </Box>
    );
  }

  const {
    lastCheckedAt,
    due,
    configured,
    running,
    hasActiveEdition,
    lastResult,
    activeOperation,
    verification,
  } = status.data;
  const readyToWithdraw = lastResult === 'withdrawal-ready';
  const operation =
    lastResult === 'verified' || readyToWithdraw ? 'sync' : 'check';
  const pendingOperation =
    activeOperation ?? (run.isPending ? run.variables : null);
  const busy = running || run.isPending;
  const result = lastResult && resultMessage[lastResult];

  return (
    <Stack gap={4}>
      <SimpleGrid as="dl" columns={{ base: 1, sm: 2 }} gap={4} m={0}>
        <Box>
          <Text as="dt" fontSize="sm" color={text.secondary}>
            Active edition
          </Text>
          <Text as="dd" fontWeight="semibold">
            {hasActiveEdition ? name : 'Unavailable'}
          </Text>
        </Box>
        <Box>
          <Text as="dt" fontSize="sm" color={text.secondary}>
            Last successful sync
          </Text>
          <Text as="dd" fontWeight="semibold">
            {lastCheckedAt
              ? syncDate.format(new Date(lastCheckedAt))
              : 'No sync yet'}
          </Text>
        </Box>
      </SimpleGrid>
      <Stack
        as="section"
        aria-labelledby={headingId}
        gap={4}
        p={{ base: 4, md: 6 }}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="xl"
        bg={surface.elevated}
      >
        <Box>
          <Heading as="h2" id={headingId} size="lg">
            {isSahih ? name : 'Quran Foundation dataset'}
          </Heading>
          <Text mt={1} color={text.secondary}>
            {isSahih
              ? 'Check or refresh the translation that Suhuf reads from Quran Foundation.'
              : 'Verify the source data before applying changes to the Quran reader.'}
          </Text>
        </Box>
        {due && !busy && operation === 'check' && (
          <Alert.Root status="warning" role="status">
            <Alert.Indicator />
            <Alert.Title>
              {isSahih ? 'Translation sync is due' : 'Quran sync is due'}
            </Alert.Title>
          </Alert.Root>
        )}
        {!configured && (
          <Alert.Root status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                Quran Foundation credentials are missing
              </Alert.Title>
              <Alert.Description>
                Set QF_CLIENT_ID and QF_CLIENT_SECRET on the backend.
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
        )}
        {result && !busy && (
          <Alert.Root
            status={result.status}
            role={result.status === 'error' ? 'alert' : 'status'}
          >
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                {isSahih
                  ? result.title
                      .replace('The Quran', name)
                      .replace(
                        'the latest Quran dataset',
                        'the latest Saheeh International dataset'
                      )
                  : result.title}
              </Alert.Title>
              {readyToWithdraw && (
                <Alert.Description>
                  Applying the withdrawal makes {isSahih ? name : 'the Quran'}{' '}
                  unavailable until a new edition is published.
                </Alert.Description>
              )}
            </Alert.Content>
          </Alert.Root>
        )}
        {verification && !busy && (
          <SimpleGrid
            as="dl"
            columns={{ base: 1, sm: 2 }}
            gap={4}
            m={0}
            p={4}
            bg={surface.base}
            borderRadius="lg"
          >
            <Box>
              <Text as="dt" color={text.secondary} fontSize="sm">
                Ayat verified
              </Text>
              <Text as="dd" fontSize="2xl" fontWeight="semibold">
                {count.format(verification.ayat)}
              </Text>
            </Box>
          </SimpleGrid>
        )}
        {run.isError && <Text role="alert">{run.error.message}</Text>}
        {pendingOperation && (
          <Text role="status" srOnly>
            {loadingText[pendingOperation]}
          </Text>
        )}
        <Button
          type="button"
          alignSelf={{ base: 'stretch', sm: 'start' }}
          disabled={!configured || busy}
          loading={busy}
          loadingText={
            pendingOperation ? loadingText[pendingOperation] : undefined
          }
          onClick={() => run.mutate(operation)}
        >
          {readyToWithdraw
            ? isSahih
              ? 'Apply translation withdrawal'
              : 'Apply withdrawal'
            : operation === 'sync'
              ? isSahih
                ? 'Sync translation now'
                : 'Sync now'
              : isSahih
                ? 'Check translation'
                : 'Check dataset'}
        </Button>
      </Stack>
    </Stack>
  );
}

function RecitationSync() {
  const queryClient = useQueryClient();
  const status = useQuery(recitationStatusQuery);
  const action = useMutation({
    mutationFn: (operation: Operation) =>
      API.post<RecitationSyncStatus>(
        operation === 'check' ? `${recitationPath}/check` : recitationPath,
        {}
      ),
    onSuccess: (data, operation) => {
      queryClient.setQueryData(recitationStatusQuery.queryKey, data);
      if (operation === 'sync') {
        void queryClient.invalidateQueries({
          queryKey: ['quran-recitation-catalog'],
        });
        void queryClient.invalidateQueries({
          queryKey: ['quran-chapter-recitation'],
        });
      }
    },
  });
  const { border, surface } = useSemanticColors();
  const data = status.data;
  const ready = data?.checkedCount != null;

  return (
    <Stack
      as="section"
      aria-labelledby="quran-recitation-catalog"
      gap={4}
      p={{ base: 4, md: 6 }}
      borderWidth="1px"
      borderColor={border.subtle}
      borderRadius="xl"
      bg={surface.elevated}
    >
      <Heading as="h2" id="quran-recitation-catalog" size="lg">
        Chapter recitations
      </Heading>
      {status.isPending && (
        <Text role="status">Loading recitation sync status…</Text>
      )}
      {status.isError && (
        <SomethingWentWrong onRetry={() => void status.refetch()} />
      )}
      {data && (
        <>
          <Text>
            {data.syncedAt
              ? `${count.format(data.count)} recording sets · Last synced ${syncDate.format(new Date(data.syncedAt))}`
              : 'No recitation catalog published yet.'}
          </Text>
          {data.due && <Text>Recitation sync is due.</Text>}
          {!data.configured && (
            <Text>Set Quran Foundation credentials to sync recitations.</Text>
          )}
          {ready && (
            <Text role="status">
              {count.format(data.checkedCount ?? 0)} recording sets verified.
            </Text>
          )}
          {action.isError && <Text role="alert">{action.error.message}</Text>}
          <Button
            type="button"
            alignSelf={{ base: 'stretch', sm: 'start' }}
            loading={action.isPending}
            disabled={!data.configured}
            onClick={() => action.mutate(ready ? 'sync' : 'check')}
          >
            {ready ? 'Sync recitations now' : 'Check recitations'}
          </Button>
        </>
      )}
    </Stack>
  );
}
