import { useExplorerRoutes } from './useExplorerRoutes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { togglePin } from '../resources.service';
import { useLocation } from 'react-router-dom';

export const useTogglePinResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const { getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const path = getResourcePath(location.pathname);

  return useMutation({
    mutationFn: async ({ id, pinned }: { id: string; pinned: boolean }) => {
      toast.startLoading(`${pinned ? 'Unpinning...' : 'Pinning...'}`);
      await togglePin(id);
      return { id, pinned };
    },
    onSuccess: ({ id, pinned }) => {
      toast.success(`${pinned ? 'Unpinned...' : 'Pinned...'}`);
      queryClient.invalidateQueries({ queryKey: ['overview'] });
      queryClient.setQueryData(['resources', path], (oldData) => {
        if (!Array.isArray(oldData)) return oldData;

        return oldData.map((item) =>
          item._id === id ? { ...item, pinned: !pinned } : item
        );
      });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
