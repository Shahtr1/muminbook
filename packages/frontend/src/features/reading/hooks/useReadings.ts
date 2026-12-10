import { queryOptions, useQuery } from '@tanstack/react-query';
import { getReadings } from '@/features/reading/api/reading.service';

export const readingsOptions = queryOptions({
  queryKey: ['readings'],
  queryFn: getReadings,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retry: false,
  staleTime: Infinity,
});

export const useReadings = () => {
  const { data = [], ...rest } = useQuery(readingsOptions);
  return { readings: data, ...rest };
};
