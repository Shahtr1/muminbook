import { useQuery } from '@tanstack/react-query';
import { getQuranStructure } from '@/features/reading/api/quran-structure.service';

export const useQuranStructure = () => {
  const { data, ...rest } = useQuery({
    queryKey: ['quran-structure'],
    queryFn: getQuranStructure,
    staleTime: Infinity,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  return { quranStructure: data, ...rest };
};
