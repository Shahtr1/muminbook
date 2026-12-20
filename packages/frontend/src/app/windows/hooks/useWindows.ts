import { useQuery } from '@tanstack/react-query';
import { getWindows, windowsQueryKey } from '../window.service';

export const useWindows = () => {
  const { data = [], ...rest } = useQuery({
    queryKey: windowsQueryKey,
    queryFn: ({ signal }) => getWindows(signal),
    refetchOnReconnect: 'always',
    refetchOnWindowFocus: 'always',
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    retry: false,
  });

  return { windows: data, ...rest };
};
