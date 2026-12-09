import { getLibraryResourcePath } from '@/features/explorer/getLibraryResourcePath';
import type { Resource } from '@/features/explorer/types';
import { useMutation } from '@tanstack/react-query';
import queryClient from '@/lib/api/queryClient';
import { useXToast } from '@/ui/toast/useXToast';
import { useLocation } from 'react-router-dom';
import { renameResource } from '@/features/explorer/resources.service';

const sanitizeName = (value = '') => value.replace(/\s+/g, ' ').trim();

export const useRenameResource = () => {
  const location = useLocation();
  const path = getLibraryResourcePath(location.pathname);
  const toast = useXToast();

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
