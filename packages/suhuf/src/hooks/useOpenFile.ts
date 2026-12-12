import type { Direction, Suhuf, SuhufConfig } from '../types';
import { useCallback } from 'react';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';
import { useQueryClient } from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { bookTabId, openWorkspaceTab } from '../workspaceTabs';

export const useOpenFile = (
  suhufId: string | undefined,
  revealTab?: (direction: Direction) => void,
  saveConfig?: (patch: SuhufConfig) => void
) => {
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

      const result = openWorkspaceTab(suhuf.config, {
        id: bookTabId(source),
        fileType: 'reading',
        source,
      });
      if (!result) {
        toast.error({
          message: 'Close a tab in this pane before opening another.',
        });
        return;
      }
      if (result.patch) (saveConfig ?? updateConfig)(result.patch);
      revealTab?.(result.direction);
    },
    [suhufId, queryClient, toast, updateConfig, revealTab, saveConfig]
  );
};
