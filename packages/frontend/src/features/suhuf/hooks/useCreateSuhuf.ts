import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@/ui/toast/useXToast';
import { createSuhuf } from '@/features/suhuf/suhuf.service';

export const useCreateSuhuf = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Parameters<typeof createSuhuf>[0]) => {
      toast.startLoading('Creating Suhuf...');
      return createSuhuf(data);
    },
    onSuccess: (data) => {
      toast.success('Suhuf created.');
      queryClient.invalidateQueries({ queryKey: ['windows'] });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
