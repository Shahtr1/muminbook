import { getLibraryResourcePath } from '@/features/explorer/getLibraryResourcePath';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@/ui/toast/useXToast';
import { moveToTrash } from '@/features/explorer/resources.service';
import { useLocation } from 'react-router-dom';

export const useMoveToTrashResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const location = useLocation();
  const path = getLibraryResourcePath(location.pathname);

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
      }
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
