import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@/ui/toast/useXToast';
import { deleteWindow } from '@/features/suhuf/window.service';

export const useDeleteWindow = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
    }: {
      id: string;
      type: string;
      typeId?: string;
    }) => {
      toast.startLoading('Deleting window...');
      return deleteWindow(id);
    },
    onSuccess: (_data, { typeId, type }) => {
      toast.success('Window deleted');
      queryClient.invalidateQueries({ queryKey: ['windows'] });
      queryClient.removeQueries({ queryKey: [type, typeId] });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
