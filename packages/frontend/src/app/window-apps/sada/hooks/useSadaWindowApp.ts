import {
  sadaIdentity,
  sadaPlaybackSessionId,
  sadaTabAppearance,
  sadaWindowAppearance,
} from '@muminbook/sada';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import useAuth from '@/features/auth/useAuth';
import type { WindowApp } from '../../../windows/types';
import { SadaTabPlaybackSource } from '../SadaTabPlaybackSource';
import { sadaRoute, sadaWindowPath } from '../sadaPaths';
import { sadaWorkspaceOptions, useSadaWorkspace } from './useSadaWorkspace';

export function useSadaWindowApp() {
  const sada = useSadaWorkspace();
  const queryClient = useQueryClient();
  // RequireSession loads the account. Window registration also runs on public pages.
  const { user } = useAuth({ enabled: false });
  const userId = user?._id;
  const prepare = useCallback(async () => {
    if (userId) {
      await queryClient.query({
        ...sadaWorkspaceOptions(userId),
        staleTime: 'static',
      });
    }
  }, [queryClient, userId]);

  return {
    identity: sadaIdentity,
    analyticsApp: 'sada',
    appearance: sadaWindowAppearance,
    tabAppearance: sadaTabAppearance,
    audioSessionId: () => sadaPlaybackSessionId,
    playbackSource: SadaTabPlaybackSource,
    route: sadaRoute,
    prepare,
    singleton: {
      open: sada.config.open,
      path: sadaWindowPath(sada.config.view),
      close: sada.close,
      clearPlaybackOnClose: true,
    },
    stateLoaded: sada.isSuccess,
    instanceId: sada.config.instanceId,
  } satisfies WindowApp;
}
