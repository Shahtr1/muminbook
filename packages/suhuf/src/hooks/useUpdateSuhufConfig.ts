import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { updateSuhufConfig } from '../suhuf.service';
import type { Suhuf, SuhufConfig } from '../types';

type Save = { patch: SuhufConfig };
type WorkspaceSaves = { confirmed: SuhufConfig | undefined; pending: Save[] };
const savesByClient = new WeakMap<QueryClient, Map<string, WorkspaceSaves>>();

function applyPatch(
  base: SuhufConfig | undefined,
  patch: SuhufConfig
): SuhufConfig {
  return {
    ...base,
    ...(patch.layout && { layout: { ...base?.layout, ...patch.layout } }),
    ...(patch.panels && { panels: patch.panels }),
    ...(patch.positions && {
      positions: { ...base?.positions, ...patch.positions },
    }),
  };
}

export const useUpdateSuhufConfig = (suhufId: string) => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const queryKey = ['suhuf', suhufId];

  return useMutation({
    scope: { id: `suhuf-config-${suhufId}` },
    mutationFn: (patch: SuhufConfig) => updateSuhufConfig(suhufId, patch),
    onMutate: (patch) => {
      void queryClient.cancelQueries({ queryKey });
      const current = queryClient.getQueryData<Suhuf>(queryKey);
      let workspaces = savesByClient.get(queryClient);
      if (!workspaces) {
        workspaces = new Map();
        savesByClient.set(queryClient, workspaces);
      }
      let workspace = workspaces.get(suhufId);
      if (!workspace) {
        workspace = { confirmed: current?.config, pending: [] };
        workspaces.set(suhufId, workspace);
      }
      const save = { patch };
      workspace.pending.push(save);
      if (current) {
        queryClient.setQueryData(queryKey, {
          ...current,
          config: applyPatch(current.config, patch),
        });
      }
      return { workspace, workspaces, save };
    },
    onSettled: (response, error, patch, context) => {
      if (error) toast.error(error);
      if (!context) return;
      const { workspace, workspaces, save } = context;
      if (!error)
        workspace.confirmed =
          response?.config ?? applyPatch(workspace.confirmed, patch);
      workspace.pending = workspace.pending.filter((entry) => entry !== save);

      // Reapply the pending edits to the last saved config. Rolling back a
      // cache snapshot could otherwise discard a newer edit or restore a failed one.
      const config = workspace.pending.reduce<SuhufConfig | undefined>(
        (base, entry) => applyPatch(base, entry.patch),
        workspace.confirmed
      );
      queryClient.setQueryData<Suhuf>(
        queryKey,
        (current) => current && { ...current, config }
      );
      if (!workspace.pending.length) workspaces.delete(suhufId);
    },
  });
};
