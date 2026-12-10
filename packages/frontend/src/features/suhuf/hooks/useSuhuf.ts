import { queryOptions, useQuery } from '@tanstack/react-query';
import { getSuhuf } from '@/features/suhuf/suhuf.service';

export const suhufOptions = (id: string | undefined) =>
  queryOptions({
    queryKey: ['suhuf', id],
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

export const useSuhuf = (id: string | undefined) => useQuery(suhufOptions(id));
