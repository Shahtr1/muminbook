import { useQuery } from '@tanstack/react-query';
import { getFileDetails } from '@muminbook/web/files/resources';

export function usePersonalFileDetails(id?: string) {
  return useQuery({
    queryKey: ['resource-file', id],
    queryFn: ({ signal }) => getFileDetails(id!, signal),
    enabled: Boolean(id),
    retry: false,
  });
}
