import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';
import { fileDetailsQueryKey } from '@muminbook/web/files/resources';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useLocation } from 'react-router-dom';
import { moveResource } from '../files/resources.service';

export const useMoveResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const { getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const oldPath = getResourcePath(location.pathname);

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
        queryKey: ['resources'],
      });
      queryClient.invalidateQueries({ queryKey: fileDetailsQueryKey });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
