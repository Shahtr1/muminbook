import { useMutationState, useQueryClient } from '@tanstack/react-query';
import type { AnalyticsApp } from '@muminbook/core';
import { useCallback } from 'react';
import { matchPath } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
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
import { suhufPlaybackSessionId } from '../suhuf/suhufPlaybackSessionId';
import { SuhufTabPlaybackSource } from '../suhuf/SuhufTabPlaybackSource';
import type { WindowApp } from '../windows/types';
import { windowsQueryKey } from '../windows/window.service';
import {
  sadaIdentity,
  sadaPlaybackSessionId,
  sadaTabAppearance,
  sadaWindowAppearance,
} from '@muminbook/sada';
import { sadaRoute, sadaWindowPath } from '../sada/sadaPaths';
import { SadaTabPlaybackSource } from '../sada/SadaTabPlaybackSource';
import {
  sadaWorkspaceOptions,
  useSadaWorkspace,
} from '../sada/hooks/useSadaWorkspace';

export function useWindowApps() {
  const sada = useSadaWorkspace();
  const queryClient = useQueryClient();
  // RequireSession loads the account. Route registration also runs on public pages.
  const { user } = useAuth({ enabled: false });
  const userId = user?._id;
  const prepareSadaWindow = useCallback(async () => {
    if (userId) await queryClient.ensureQueryData(sadaWorkspaceOptions(userId));
  }, [queryClient, userId]);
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
    Sada: {
      identity: sadaIdentity,
      analyticsApp: 'sada',
      appearance: sadaWindowAppearance,
      tabAppearance: sadaTabAppearance,
      audioSessionId: () => sadaPlaybackSessionId,
      playbackSource: SadaTabPlaybackSource,
      route: sadaRoute,
      prepare: prepareSadaWindow,
      singleton: {
        open: sada.config.open,
        path: sadaWindowPath(sada.config.view),
        close: sada.close,
        clearPlaybackOnClose: true,
      },
      stateLoaded: sada.isSuccess,
      instanceId: sada.config.instanceId,
    },
    Suhuf: {
      identity: suhufIdentity,
      analyticsApp: 'suhuf',
      appearance: suhufWindowAppearance,
      tabAppearance: suhufTabAppearance,
      audioSessionId: suhufPlaybackSessionId,
      playbackSource: SuhufTabPlaybackSource,
      route: suhufRoute,
      prepare: prepareSuhufWindow,
      rename: (id, title) => renameSuhuf({ id, title }),
      renamingIds,
      creatingTitle: creation?.title,
      contentQueryKey: (id) => ['suhuf', id],
    },
  } satisfies Record<
    string,
    WindowApp & { analyticsApp: Exclude<AnalyticsApp, 'explorer'> }
  >;

  return { windowApps, refreshWindows };
}
