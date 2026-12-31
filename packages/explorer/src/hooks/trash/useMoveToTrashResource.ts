import { useExplorerRoutes } from '../../routing/hooks/useExplorerRoutes';
import { invalidateFileAvailability } from '@muminbook/web/files/resources';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { moveToTrash } from '../../files/resources.service';
import { useLocation } from 'react-router-dom';

export const useMoveToTrashResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const { getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const path = getResourcePath(location.pathname);

  return useMutation({
    mutationFn: async (id: Parameters<typeof moveToTrash>[0]) => {
      toast.startLoading('Moving to trash...');
      return await moveToTrash(id);
    },
    onSuccess: (trashedResource, id) => {
      toast.success('Moved to trash');
      if (id) {
        queryClient.setQueryData(['resources', path], (oldData) => {
          if (!Array.isArray(oldData)) return oldData;
          return oldData.filter((item) => item._id !== id);
        });
        queryClient.invalidateQueries({
          queryKey: ['trash'],
        });
        queryClient.invalidateQueries({ queryKey: ['isTrashEmpty'] });
        queryClient.invalidateQueries({ queryKey: ['overview'] });
        queryClient.invalidateQueries({ queryKey: ['resources'] });
        void invalidateFileAvailability(queryClient);
      }
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
