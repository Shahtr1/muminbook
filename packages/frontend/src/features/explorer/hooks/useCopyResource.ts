import { useMutation } from '@tanstack/react-query';
import queryClient from '@/lib/api/queryClient';
import { useXToast } from '@/ui/toast/useXToast';
import { copyResource } from '@/features/explorer/resources.service';

export const useCopyResource = () => {
  const toast = useXToast();

  return useMutation({
    mutationFn: async (variables: Parameters<typeof copyResource>[0]) => {
      toast.startLoading('Copying resource...');
      return await copyResource(variables);
    },
    onSuccess: (copiedResource, variables) => {
      toast.success('Resource copied');
      queryClient.invalidateQueries({
        queryKey: ['resources', variables.destinationPath],
      });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
