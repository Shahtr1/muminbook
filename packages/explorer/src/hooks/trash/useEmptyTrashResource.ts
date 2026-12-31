import { useMutation, useQueryClient } from '@tanstack/react-query';
import { invalidateFileAvailability } from '@muminbook/web/files/resources';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { emptyTrash } from '../../files/resources.service';

export const useEmptyTrashResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      toast.startLoading('Emptying trash...');
      return await emptyTrash();
    },
    onSuccess: () => {
      toast.success('Trash emptied');
      queryClient.invalidateQueries({
        queryKey: ['trash'],
      });
      queryClient.invalidateQueries({ queryKey: ['isTrashEmpty'] });
      void invalidateFileAvailability(queryClient);
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
