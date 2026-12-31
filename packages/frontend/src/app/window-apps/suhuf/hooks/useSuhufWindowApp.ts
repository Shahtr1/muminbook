import {
  clearSuhufPositionRecovery,
  createSuhufMutationKey,
  prepareSuhuf,
  renameSuhufMutationKey,
  suhufIdentity,
  suhufTabAppearance,
  suhufWindowAppearance,
  useRenameSuhuf,
} from '@muminbook/suhuf';
import { useMutationState, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { matchPath } from 'react-router-dom';
import type { WindowApp } from '../../../windows/types';
import { SuhufTabPlaybackSource } from '../SuhufTabPlaybackSource';
import { suhufPlaybackSessionId } from '../suhufPlaybackSessionId';
import { suhufRoute } from './useOpenSuhuf';

export function useSuhufWindowApp(onRenamed: () => void | Promise<void>) {
  const queryClient = useQueryClient();
  const prepare = useCallback(
    async (pathname: string) => {
      const id = matchPath(suhufRoute, pathname)?.params.id;
      if (id) await prepareSuhuf(queryClient, id);
    },
    [queryClient]
  );
  const { mutateAsync: renameSuhuf } = useRenameSuhuf(onRenamed);
  const renamingIds = useMutationState({
    filters: { mutationKey: renameSuhufMutationKey, status: 'pending' },
    select: ({ state }) => (state.variables as { id: string } | undefined)?.id,
  });
  const [creation] = useMutationState({
    filters: { mutationKey: createSuhufMutationKey, status: 'pending' },
    select: ({ state }) => state.variables as { title?: string } | undefined,
  });

  return {
    identity: suhufIdentity,
    analyticsApp: 'suhuf',
    appearance: suhufWindowAppearance,
    tabAppearance: suhufTabAppearance,
    audioSessionId: suhufPlaybackSessionId,
    playbackSource: SuhufTabPlaybackSource,
    route: suhufRoute,
    prepare,
    rename: (id, title) => renameSuhuf({ id, title }),
    renamingIds,
    creatingTitle: creation?.title,
    contentQueryKey: (id) => ['suhuf', id],
    onDeleted: clearSuhufPositionRecovery,
  } satisfies WindowApp;
}
