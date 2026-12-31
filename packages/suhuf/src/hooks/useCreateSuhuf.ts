import { useMutation } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { createSuhuf } from '../services/suhuf.service';

export const createSuhufMutationKey = ['suhuf', 'create'] as const;

export const useCreateSuhuf = (
  onCreated?: (
    result: Awaited<ReturnType<typeof createSuhuf>>,
    request: Parameters<typeof createSuhuf>[0]
  ) => void
) => {
  const toast = useXToast();

  return useMutation({
    mutationKey: createSuhufMutationKey,
    mutationFn: async (data: Parameters<typeof createSuhuf>[0]) => {
      toast.startLoading('Creating Suhuf...');
      return createSuhuf(data);
    },
    onSuccess: (result, request) => {
      toast.success('Suhuf created.');
      onCreated?.(result, request);
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
