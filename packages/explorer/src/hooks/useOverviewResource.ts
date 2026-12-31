import { useQuery } from '@tanstack/react-query';
import { getOverview } from '../files/resources.service';

const Overview = 'overview';

export const useOverviewResource = () => {
  const { data = { pinned: [], quickAccess: [] }, ...rest } = useQuery({
    queryKey: [Overview],
    queryFn: getOverview,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  return { overview: data, ...rest };
};
