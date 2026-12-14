import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { matchPath } from 'react-router-dom';
import {
  createSuhufMutationKey,
  prepareSuhuf,
  renameSuhufMutationKey,
  suhufIdentity,
  suhufTabAppearance,
  suhufWindowAppearance,
  useRenameSuhuf,
} from '@muminbook/suhuf';
import { suhufRoute } from '../suhuf/hooks/useOpenSuhuf';
import type { WindowApp } from '../windows/types';
import { windowsQueryKey } from '../windows/window.service';

export function useWindowApps() {
  const queryClient = useQueryClient();
  const prepareSuhufWindow = useCallback(
    async (pathname: string) => {
      const id = matchPath(suhufRoute, pathname)?.params.id;
      if (id) await prepareSuhuf(queryClient, id);
    },
    [queryClient]
  );
  const refreshWindows = () =>
    queryClient.invalidateQueries({ queryKey: windowsQueryKey });
  const { mutateAsync: renameSuhuf } = useRenameSuhuf(refreshWindows);
  const renamingIds = useMutationState({
    filters: { mutationKey: renameSuhufMutationKey, status: 'pending' },
    select: ({ state }) => (state.variables as { id: string } | undefined)?.id,
  });
  const [creation] = useMutationState({
    filters: { mutationKey: createSuhufMutationKey, status: 'pending' },
    select: ({ state }) => state.variables as { title?: string } | undefined,
  });
  const windowApps = {
    Suhuf: {
      identity: suhufIdentity,
      appearance: suhufWindowAppearance,
      tabAppearance: suhufTabAppearance,
      route: suhufRoute,
      prepare: prepareSuhufWindow,
      rename: (id, title) => renameSuhuf({ id, title }),
      renamingIds,
      creatingTitle: creation?.title,
      contentQueryKey: (id) => ['suhuf', id],
    },
  } satisfies Record<string, WindowApp>;

  return { windowApps, refreshWindows };
}
