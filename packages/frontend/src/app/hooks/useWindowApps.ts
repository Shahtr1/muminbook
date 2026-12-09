import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { matchPath } from 'react-router-dom';
import { useRenameSuhuf } from '@/features/suhuf/hooks/useRenameSuhuf';
import { prepareSuhuf } from '@/features/suhuf/prepareSuhuf';
import {
  suhufIdentity,
  suhufTabAppearance,
  suhufWindowAppearance,
} from '@/features/suhuf/suhufIdentity';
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
  const refreshWindows = () => {
    void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
  };
  const { mutate: renameSuhuf } = useRenameSuhuf(refreshWindows);
  const windowApps = {
    Suhuf: {
      identity: suhufIdentity,
      appearance: suhufWindowAppearance,
      tabAppearance: suhufTabAppearance,
      route: suhufRoute,
      prepare: prepareSuhufWindow,
      rename: (id, title) => renameSuhuf({ id, title }),
      contentQueryKey: (id) => ['suhuf', id],
    },
  } satisfies Record<string, WindowApp>;

  return { windowApps, refreshWindows };
}
