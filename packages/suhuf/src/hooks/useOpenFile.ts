import type { Suhuf, SuhufPanel } from '../types';
import { useCallback } from 'react';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';
import { useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';

export const useOpenFile = (suhufId: string | undefined) => {
  const toast = useXToast();
  const { mutate: updateConfig } = useUpdateSuhufConfig(suhufId!);
  const queryClient = useQueryClient();

  return useCallback(
    (source?: string) => {
      if (!suhufId) {
        toast.error({ message: 'No suhuf selected' });
        return;
      }

      if (!source) {
        toast.error({ message: 'No source present' });
        return;
      }

      const suhuf = queryClient.getQueryData<Suhuf>(['suhuf', suhufId]);

      if (!suhuf || !suhuf.config) {
        toast.error({ message: 'No suhuf found with the given ID' });
        return;
      }

      const panels = suhuf.config.panels ?? [];

      if (!panels.length) {
        toast.error({ message: 'No panels configured' });
        return;
      }

      const hasActivePanel = panels.some((panel) => panel.active);

      if (!hasActivePanel) {
        toast.error({ message: 'No active panel selected' });
        return;
      }

      const updatedPanels = panels.map<SuhufPanel>((panel) =>
        panel.active
          ? {
              ...panel,
              source,
              fileType: 'reading',
              division:
                panel.fileType === 'reading' && panel.source === source
                  ? panel.division
                  : undefined,
              scrollPosition:
                panel.fileType === 'reading' && panel.source === source
                  ? panel.scrollPosition
                  : undefined,
            }
          : panel
      );

      updateConfig({ panels: updatedPanels });
    },
    [suhufId, queryClient, toast, updateConfig]
  );
};
