import { useQuery } from '@tanstack/react-query';
import {
  fileDetailsQueryKey,
  getFileDetails,
} from '@muminbook/web/files/resources';

export function usePersonalFileDetails(id?: string) {
  return useQuery({
    queryKey: [...fileDetailsQueryKey, id],
    queryFn: ({ signal }) => getFileDetails(id!, signal),
    enabled: Boolean(id),
    retry: false,
  });
}
