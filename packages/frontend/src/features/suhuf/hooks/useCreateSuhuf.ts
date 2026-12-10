import { useMutation } from '@tanstack/react-query';
import { useXToast } from '@/ui/toast/useXToast';
import { createSuhuf } from '@/features/suhuf/suhuf.service';

export const useCreateSuhuf = (onCreated?: () => void) => {
  const toast = useXToast();

  return useMutation({
    mutationFn: async (data: Parameters<typeof createSuhuf>[0]) => {
      toast.startLoading('Creating Suhuf...');
      return createSuhuf(data);
    },
    onSuccess: () => {
      toast.success('Suhuf created.');
      onCreated?.();
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
