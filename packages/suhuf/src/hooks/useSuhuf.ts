import { queryOptions, useQuery } from '@tanstack/react-query';
import { fileAvailabilityQueryMeta } from '@muminbook/web/files/resources';
import { getSuhuf } from '../suhuf.service';

export const suhufOptions = (id: string | undefined) =>
  queryOptions({
    queryKey: ['suhuf', id],
    meta: fileAvailabilityQueryMeta,
    queryFn: () => {
      if (!id) throw new Error('A Suhuf ID is required');
      return getSuhuf(id);
    },
    enabled: !!id,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: 10_000,
  });

export const useSuhuf = (id: string | undefined) =>
  useQuery({
    ...suhufOptions(id),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
