import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useCallback } from 'react';
import { updateSuhufConfig } from '../services/suhuf.service';
import type { Suhuf, SuhufConfig } from '../types';

type Save = {
  patch: SuhufConfig;
  workspace: WorkspaceSaves;
  hadWorkspace: boolean;
};
type WorkspaceSaves = {
  confirmed: SuhufConfig | undefined;
  pending: Save[];
  tabsRevision: number;
};
const savesByClient = new WeakMap<QueryClient, Map<string, WorkspaceSaves>>();

function applyPatch(
  base: SuhufConfig | undefined,
  patch: SuhufConfig
): SuhufConfig {
  return {
    ...base,
    ...(patch.recitationAyah !== undefined && {
      recitationAyah: patch.recitationAyah,
    }),
    ...(patch.layout && { layout: { ...base?.layout, ...patch.layout } }),
    ...(patch.panels && { panels: patch.panels }),
    ...(patch.fileTreeFolders && {
      fileTreeFolders: { ...base?.fileTreeFolders, ...patch.fileTreeFolders },
    }),
    ...(patch.positions && {
      positions: { ...base?.positions, ...patch.positions },
    }),
    ...(patch.connectionTargets && {
      connectionTargets: {
        ...base?.connectionTargets,
        ...patch.connectionTargets,
      },
    }),
    ...(patch.connectionHistory && {
      connectionHistory: patch.connectionHistory,
    }),
    ...(patch.readingFiles && {
      readingFiles: {
        ...base?.readingFiles,
        ...Object.fromEntries(
          Object.entries(patch.readingFiles).map(([key, fields]) => [
            key,
            { ...base?.readingFiles?.[key], ...fields },
          ])
        ),
      },
    }),
  };
}

export const useUpdateSuhufConfig = (suhufId: string) => {
  const toast = useXToast();
  const queryClient = useQueryClient();
  const enqueue = useCallback(
    (patch: SuhufConfig) => {
      const queryKey = ['suhuf', suhufId];
      const current = queryClient.getQueryData<Suhuf>(queryKey);
      void queryClient.cancelQueries({ queryKey, exact: true });
      let workspaces = savesByClient.get(queryClient);
      if (!workspaces) {
        workspaces = new Map();
        savesByClient.set(queryClient, workspaces);
      }
      let workspace = workspaces.get(suhufId);
      if (!workspace) {
        workspace = {
          confirmed: current?.config,
          pending: [],
          tabsRevision: current?.tabsRevision ?? 0,
        };
        workspaces.set(suhufId, workspace);
      }
      const save = { patch, workspace, hadWorkspace: Boolean(current) };
      workspace.pending.push(save);
      if (current) {
        queryClient.setQueryData(queryKey, {
          ...current,
          config: applyPatch(current.config, patch),
        });
      }
      return save;
    },
    [queryClient, suhufId]
  );

  const {
    mutate: submit,
    mutateAsync: submitAsync,
    ...state
  } = useMutation<Suhuf | undefined, Error, Save>({
    scope: { id: `suhuf-config-${suhufId}` },
    mutationFn: async ({ patch, workspace, hadWorkspace }) => {
      // A queued position save must not run after its window was deleted.
      if (hadWorkspace && !queryClient.getQueryData<Suhuf>(['suhuf', suhufId]))
        return;
      return updateSuhufConfig(suhufId, {
        ...patch,
        ...((patch.panels ||
          patch.layout?.fileTabs ||
          patch.layout?.connectionTabs) && {
          tabsRevision: workspace.tabsRevision,
        }),
      });
    },
    onSettled: (response, error, save) => {
      // A position save can finish after its window has been deleted. Its
      // workspace query is removed on successful deletion, so there is no
      // draft to restore or error to show in that case.
      const workspaceExists = Boolean(
        queryClient.getQueryData<Suhuf>(['suhuf', suhufId])
      );
      if (error && (!save.hadWorkspace || workspaceExists)) toast.error(error);
      const { workspace, patch } = save;
      if (!error)
        workspace.confirmed =
          response?.config ?? applyPatch(workspace.confirmed, patch);
      if (!error)
        workspace.tabsRevision =
          response?.tabsRevision ??
          workspace.tabsRevision +
            Number(
              Boolean(
                patch.panels ||
                patch.layout?.fileTabs ||
                patch.layout?.connectionTabs
              )
            );
      workspace.pending = workspace.pending.filter((entry) => entry !== save);

      // Reapply the pending edits to the last saved config. Rolling back a
      // cache snapshot could otherwise discard a newer edit or restore a failed one.
      const config = workspace.pending.reduce<SuhufConfig | undefined>(
        (base, entry) => applyPatch(base, entry.patch),
        workspace.confirmed
      );
      queryClient.setQueryData<Suhuf>(
        ['suhuf', suhufId],
        (current) =>
          current && {
            ...current,
            config,
            ...(!error &&
              (response?.tabsRevision !== undefined ||
                patch.panels ||
                patch.layout?.fileTabs ||
                patch.layout?.connectionTabs) && {
                tabsRevision: workspace.tabsRevision,
              }),
            ...(response?.unavailableFileIds !== undefined && {
              unavailableFileIds: response.unavailableFileIds,
            }),
          }
      );
      if (!workspace.pending.length)
        savesByClient.get(queryClient)?.delete(suhufId);
      if (error && !workspace.pending.length)
        void queryClient.invalidateQueries({
          queryKey: ['suhuf', suhufId],
          exact: true,
        });
    },
  });

  return {
    ...state,
    // Write before submitting so the next workspace action reads the edited config.
    mutate: useCallback(
      (patch: SuhufConfig, options?: Parameters<typeof submit>[1]) =>
        submit(enqueue(patch), options),
      [enqueue, submit]
    ),
    mutateAsync: useCallback(
      (patch: SuhufConfig) => submitAsync(enqueue(patch)),
      [enqueue, submitAsync]
    ),
  };
};
