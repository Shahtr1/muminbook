import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@/ui/toast/useXToast';
import { deleteResource } from '@/features/explorer/resources.service';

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
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
