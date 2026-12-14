import { useMutationState, useQueryClient } from '@tanstack/react-query';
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
import type { WindowApp } from '../windows/types';
import { windowsQueryKey } from '../windows/window.service';
import {
  playerIdentity,
  playerTabAppearance,
  playerWindowAppearance,
} from '@muminbook/player';
import { playerRoute, playerWindowPath } from '../player/playerPaths';
import {
  playerWorkspaceOptions,
  usePlayerWorkspace,
} from '../player/hooks/usePlayerWorkspace';

export function useWindowApps() {
  const player = usePlayerWorkspace();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?._id;
  const preparePlayerWindow = useCallback(async () => {
    if (userId)
      await queryClient.ensureQueryData(playerWorkspaceOptions(userId));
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
    Player: {
      identity: playerIdentity,
      appearance: playerWindowAppearance,
      tabAppearance: playerTabAppearance,
      route: playerRoute,
      prepare: preparePlayerWindow,
      singleton: {
        open: player.config.open,
        path: playerWindowPath(player.config.view),
        close: () => player.save({ open: false }),
      },
    },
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
