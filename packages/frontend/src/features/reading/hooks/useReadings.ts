import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  getReading,
  getReadings,
} from '@/features/reading/api/reading.service';
import { useMemo } from 'react';
import { QuranDivisionType } from '@muminbook/shared';

export const useReadings = () => {
  const { data = [], ...rest } = useQuery({
    queryKey: ['readings'],
    queryFn: getReadings,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: Infinity,
  });

  return { readings: data, ...rest };
};
