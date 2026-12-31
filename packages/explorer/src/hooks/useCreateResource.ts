import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { createResource } from '../files/resources.service';

export const useCreateResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: Parameters<typeof createResource>[0]) => {
      toast.startLoading('Creating resource...');
      return await createResource(variables);
    },
    onSuccess: ({ type }, variables) => {
      toast.success(`${type === 'file' ? 'File' : 'Folder'} created.`);
      queryClient.invalidateQueries({
        queryKey: ['resources', variables.path],
      });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
