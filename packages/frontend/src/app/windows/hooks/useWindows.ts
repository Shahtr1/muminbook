import { useQuery } from '@tanstack/react-query';
import { getWindows, windowsQueryKey } from '../window.service';

export const useWindows = () => {
  const { data = [], ...rest } = useQuery({
    queryKey: windowsQueryKey,
    queryFn: () => getWindows(),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  return { windows: data, ...rest };
};
