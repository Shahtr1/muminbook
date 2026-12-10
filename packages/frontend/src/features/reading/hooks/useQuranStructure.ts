import { queryOptions, useQuery } from '@tanstack/react-query';
import { getQuranStructure } from '@/features/reading/api/quran-structure.service';

export const quranStructureOptions = queryOptions({
  queryKey: ['quran-structure'],
  queryFn: getQuranStructure,
  staleTime: Infinity,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retry: false,
});

export const useQuranStructure = () => {
  const { data, ...rest } = useQuery(quranStructureOptions);
  return { quranStructure: data, ...rest };
};
