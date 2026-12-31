import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { togglePin } from '../files/resources.service';
import type { Resource } from '../files/types';

const pinMutation = { mutationKey: ['explorer', 'toggle-pin'], exact: true };

export const useTogglePinResource = () => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const isPinPending = useIsMutating(pinMutation) > 0;

  const { mutate } = useMutation({
    mutationKey: pinMutation.mutationKey,
    mutationFn: async ({ id, pinned }: { id: string; pinned: boolean }) => {
      toast.startLoading(`${pinned ? 'Unpinning...' : 'Pinning...'}`);
      await togglePin(id);
      return { id, pinned };
    },
    onSuccess: async ({ id, pinned }) => {
      queryClient.setQueriesData<Resource[]>(
        { queryKey: ['resources'] },
        (oldData) =>
          Array.isArray(oldData)
            ? oldData.map((item) =>
                item._id === id ? { ...item, pinned: !pinned } : item
              )
            : oldData
      );
      await queryClient.invalidateQueries({ queryKey: ['overview'] });
      toast.success(`${pinned ? 'Unpinned...' : 'Pinned...'}`);
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });

  return {
    isPinPending,
    toggle: (resource: Parameters<typeof mutate>[0]) => {
      if (queryClient.isMutating(pinMutation) === 0) mutate(resource);
    },
  };
};
