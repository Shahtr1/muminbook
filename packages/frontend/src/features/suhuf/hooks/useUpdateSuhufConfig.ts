import type { Suhuf, SuhufConfig } from '@/features/suhuf/types';
import { useXToast } from '@/ui/toast/useXToast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateSuhufConfig } from '@/features/suhuf/suhuf.service';

export const useUpdateSuhufConfig = (suhufId: string) => {
  const toast = useXToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (configUpdate: SuhufConfig) => {
      return await updateSuhufConfig(suhufId, configUpdate);
    },

    onMutate: async (configUpdate) => {
      await queryClient.cancelQueries({ queryKey: ['suhuf', suhufId] });

      const previous = queryClient.getQueryData<Suhuf>(['suhuf', suhufId]);

      queryClient.setQueryData<Suhuf>(['suhuf', suhufId], (old) => {
        if (!old) return old;

        const newConfig = { ...old.config };

        // Deep merge layout safely
        if (configUpdate.layout) {
          newConfig.layout = {
            ...old.config?.layout,
            ...configUpdate.layout,
          };
        }

        // Replace panels fully if provided
        if (configUpdate.panels) {
          newConfig.panels = configUpdate.panels;
        }

        return {
          ...old,
          config: newConfig,
        };
      });

      return { previous };
    },

    onError: (error, _, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['suhuf', suhufId], context.previous);
      }
      toast.error(error);
    },
  });
};
