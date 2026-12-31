import { useMutation, useQueryClient } from '@tanstack/react-query';
import { invalidateFileAvailability } from '@muminbook/web/files/resources';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { deleteResource } from '../../files/resources.service';

export const useDeleteResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      toast.startLoading('Deleting resource...');
      return deleteResource(id);
    },
    onSuccess: () => {
      toast.success('Resource deleted permanently');

      queryClient.invalidateQueries({ queryKey: ['trash'] });
      queryClient.invalidateQueries({ queryKey: ['isTrashEmpty'] });
      void invalidateFileAvailability(queryClient);
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
