import { useMutation } from '@tanstack/react-query';
import queryClient from '@/lib/api/queryClient';
import { useXToast } from '@/ui/toast/useXToast';
import { createResource } from '@/features/explorer/resources.service';

export const useCreateResource = () => {
  const toast = useXToast();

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
