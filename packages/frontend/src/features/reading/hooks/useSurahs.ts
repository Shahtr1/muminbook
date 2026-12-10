import { queryOptions, useQuery } from '@tanstack/react-query';
import { getSurahs } from '@/features/reading/api/surah.service';

export const surahsOptions = queryOptions({
  queryKey: ['surahs'],
  queryFn: getSurahs,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retry: false,
  staleTime: Infinity,
});

export const useSurahs = () => {
  const { data = [], ...rest } = useQuery(surahsOptions);
  return { surahs: data, ...rest };
};
