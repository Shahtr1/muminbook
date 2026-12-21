import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { deleteWindow, windowsQueryKey } from '../window.service';
import type { WorkspaceWindow } from '../types';

const deleteWindowMutationKey = ['windows', 'delete'] as const;

export const useDeleteWindow = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: deleteWindowMutationKey,
    mutationFn: async ({ id }: { id: string; contentQueryKey: QueryKey }) => {
      toast.startLoading('Deleting window...');
      return deleteWindow(id);
    },
    onSuccess: async (_data, { id, contentQueryKey }) => {
      // A departing app may finish a position save after deletion. Remove its
      // cached workspace before notifying listeners that the close succeeded.
      queryClient.removeQueries({ queryKey: contentQueryKey });
      toast.success('Window deleted');
      await queryClient.cancelQueries({
        queryKey: windowsQueryKey,
        exact: true,
      });
      queryClient.setQueryData<WorkspaceWindow[]>(windowsQueryKey, (windows) =>
        windows?.filter(({ _id }) => _id !== id)
      );
      void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
