import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { copyResource } from '../files/resources.service';

export const useCopyResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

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
