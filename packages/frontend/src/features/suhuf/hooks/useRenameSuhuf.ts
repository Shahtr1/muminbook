import { useMutation } from '@tanstack/react-query';
import queryClient from '@/lib/api/queryClient';
import { useXToast } from '@/ui/toast/useXToast';
import { renameSuhuf } from '@/features/suhuf/suhuf.service';

export const useRenameSuhuf = () => {
  const toast = useXToast();

  return useMutation({
    mutationFn: async (variables: Parameters<typeof renameSuhuf>[0]) => {
      toast.startLoading('Renaming suhuf...');
      return await renameSuhuf(variables);
    },
    onSuccess: (updatedSuhuf, variables) => {
      toast.success('Suhuf renamed.');
      queryClient.invalidateQueries({ queryKey: ['suhuf', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['windows'] });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
