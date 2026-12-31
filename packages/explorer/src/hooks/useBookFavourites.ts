import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import API from '@muminbook/web/transport';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { useExplorerOpenActions } from '../routing/ExplorerRoutesProvider';

export function useBookFavourites() {
  const { accountId } = useExplorerOpenActions();
  const client = useQueryClient();
  const toast = useToast();
  const queryKey = ['book-favourites', accountId];
  const query = useQuery({
    queryKey,
    enabled: Boolean(accountId),
    queryFn: () => API.get<string[]>('/books/favourites'),
  });
  const mutation = useMutation({
    mutationFn: (change: { source: string; saved: boolean }) =>
      API.patch<string[]>('/books/favourites', change),
    onSuccess: (books) => client.setQueryData(queryKey, books),
    onError: () =>
      toast({ status: 'error', title: 'Could not save the favourite' }),
  });
  return { ...query, change: mutation.mutate, changing: mutation.isPending };
}
