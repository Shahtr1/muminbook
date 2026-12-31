import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { fileAvailabilityQueryMeta } from '@muminbook/web/files/resources';
import { getSuhuf } from '../services/suhuf.service';

export function isSavingWorkspace(
  client: ReturnType<typeof useQueryClient>,
  id: string | undefined
) {
  return (
    client.isMutating({
      predicate: (mutation) =>
        mutation.options.scope?.id === `suhuf-config-${id}`,
    }) > 0
  );
}

export const suhufOptions = (id: string | undefined) =>
  queryOptions({
    queryKey: ['suhuf', id],
    meta: fileAvailabilityQueryMeta,
    queryFn: ({ signal }) => {
      if (!id) throw new Error('A Suhuf ID is required');
      return getSuhuf(id, signal);
    },
    enabled: !!id,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: 10_000,
  });

export const useSuhuf = (id: string | undefined) => {
  const client = useQueryClient();
  const saving = () => isSavingWorkspace(client, id);
  return useQuery({
    ...suhufOptions(id),
    staleTime: 0,
    refetchOnMount: () => !saving(),
    refetchOnWindowFocus: () => !saving(),
    refetchOnReconnect: () => !saving(),
    refetchInterval: () => (saving() ? false : 15_000),
    refetchIntervalInBackground: false,
  });
};
