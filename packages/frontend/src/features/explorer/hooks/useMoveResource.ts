import { getLibraryResourcePath } from '@/features/explorer/getLibraryResourcePath';
import { useMutation } from '@tanstack/react-query';
import queryClient from '@/lib/api/queryClient';
import { useXToast } from '@/ui/toast/useXToast';
import { useLocation } from 'react-router-dom';
import { moveResource } from '@/features/explorer/resources.service';

export const useMoveResource = () => {
  const toast = useXToast();
  const location = useLocation();
  const oldPath = getLibraryResourcePath(location.pathname);

  return useMutation({
    mutationFn: async (variables: Parameters<typeof moveResource>[0]) => {
      toast.startLoading('Moving resource...');
      return await moveResource(variables);
    },
    onSuccess: (movedResource, variables) => {
      toast.success('Resource moved');
      queryClient.setQueryData(['resources', oldPath], (oldData) => {
        if (!Array.isArray(oldData)) return oldData;
        return oldData.filter((item) => item._id !== variables.id);
      });
      queryClient.invalidateQueries({
        queryKey: ['resources', variables.destinationPath],
      });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
