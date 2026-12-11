import { useExplorerRoutes } from './useExplorerRoutes';
import type { Resource } from '../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useLocation } from 'react-router-dom';
import { renameResource } from '../resources.service';

const sanitizeName = (value = '') => value.replace(/\s+/g, ' ').trim();

export const useRenameResource = () => {
  const { getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const path = getResourcePath(location.pathname);
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: Parameters<typeof renameResource>[0]) => {
      toast.startLoading('Renaming resource...');
      return await renameResource(variables);
    },
    onSuccess: (updatedResource, variables) => {
      toast.success('Resource renamed.');
      const sanitized = sanitizeName(variables.name);
      queryClient.setQueryData<Resource[]>(['resources', path], (oldData) => {
        if (!oldData) return oldData;

        return oldData.map((item) =>
          item._id === variables.id
            ? {
                ...item,
                name:
                  item.type === 'file' && !sanitized.endsWith('.txt')
                    ? `${sanitized}.txt`
                    : sanitized,
              }
            : item
        );
      });
    },
    onError: toast.error,
    onSettled: toast.stopLoading,
  });
};
