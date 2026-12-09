import { queryOptions, useQuery } from '@tanstack/react-query';
import { getJuz } from '@/features/reading/api/juz.service';

export const juzOptions = queryOptions({
  queryKey: ['juzList'],
  queryFn: getJuz,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retry: false,
  staleTime: Infinity,
});

export const useJuz = () => {
  const { data = [], ...rest } = useQuery(juzOptions);
  return { juzList: data, ...rest };
};
