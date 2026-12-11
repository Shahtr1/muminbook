import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { renameSuhuf } from '../suhuf.service';

export const useRenameSuhuf = (onRenamed?: () => void) => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: Parameters<typeof renameSuhuf>[0]) => {
      toast.startLoading('Renaming suhuf...');
      return await renameSuhuf(variables);
    },
    onSuccess: (updatedSuhuf, variables) => {
      toast.success('Suhuf renamed.');
      queryClient.invalidateQueries({ queryKey: ['suhuf', variables.id] });
      onRenamed?.();
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
