import { useQuery } from '@tanstack/react-query';
import { getSurahs } from '@/features/reading/api/surah.service';

export const useSurahs = () => {
  const { data = [], ...rest } = useQuery({
    queryKey: ['surahs'],
    queryFn: getSurahs,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: Infinity,
  });

  return { surahs: data, ...rest };
};
