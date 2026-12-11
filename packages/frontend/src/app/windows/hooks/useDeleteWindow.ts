import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { deleteWindow, windowsQueryKey } from '../window.service';

export const useDeleteWindow = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id }: { id: string; contentQueryKey: QueryKey }) => {
      toast.startLoading('Deleting window...');
      return deleteWindow(id);
    },
    onSuccess: (_data, { contentQueryKey }) => {
      toast.success('Window deleted');
      queryClient.invalidateQueries({ queryKey: windowsQueryKey });
      queryClient.removeQueries({ queryKey: contentQueryKey });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
