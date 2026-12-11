import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { restoreAllFromTrash } from '../../resources.service';

export const useRestoreAllResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      toast.startLoading('Restoring from trash...');
      return await restoreAllFromTrash();
    },
    onSuccess: () => {
      toast.success('All possible resources restored');
      queryClient.invalidateQueries({
        queryKey: ['trash'],
      });
      queryClient.invalidateQueries({ queryKey: ['isTrashEmpty'] });
      queryClient.invalidateQueries({
        queryKey: ['resources'],
      });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
