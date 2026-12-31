import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { renameSuhuf } from '../services/suhuf.service';

export const renameSuhufMutationKey = ['suhuf', 'rename'] as const;

export const useRenameSuhuf = (onRenamed?: () => void | Promise<void>) => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: renameSuhufMutationKey,
    mutationFn: async (variables: Parameters<typeof renameSuhuf>[0]) => {
      toast.startLoading('Renaming suhuf...');
      return await renameSuhuf(variables);
    },
    onSuccess: async (_updatedSuhuf, variables) => {
      toast.success('Suhuf renamed.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['suhuf', variables.id] }),
        onRenamed?.(),
      ]);
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
