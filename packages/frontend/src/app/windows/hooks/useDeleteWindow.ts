import {
  useMutation,
  useMutationState,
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

  const closingIds = useMutationState({
    filters: { mutationKey: deleteWindowMutationKey, status: 'pending' },
    select: ({ state }) => (state.variables as { id: string } | undefined)?.id,
  });
  const mutation = useMutation({
    mutationKey: deleteWindowMutationKey,
    mutationFn: async ({ id }: { id: string; contentQueryKey: QueryKey }) => {
      toast.startLoading('Deleting window...');
      return deleteWindow(id);
    },
    onSuccess: async (_data, { id, contentQueryKey }) => {
      toast.success('Window deleted');
      await queryClient.cancelQueries({
        queryKey: windowsQueryKey,
        exact: true,
      });
      queryClient.setQueryData<WorkspaceWindow[]>(windowsQueryKey, (windows) =>
        windows?.filter(({ _id }) => _id !== id)
      );
      void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
      queryClient.removeQueries({ queryKey: contentQueryKey });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
  return { ...mutation, closingIds };
};
