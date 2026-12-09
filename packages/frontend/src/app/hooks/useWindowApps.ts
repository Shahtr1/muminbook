import { useQueryClient } from '@tanstack/react-query';
import { useRenameSuhuf } from '@/features/suhuf/hooks/useRenameSuhuf';
import { suhufRoute } from '../suhuf/hooks/useOpenSuhuf';
import type { WindowApp } from '../windows/types';
import { windowsQueryKey } from '../windows/window.service';

export function useWindowApps() {
  const queryClient = useQueryClient();
  const refreshWindows = () => {
    void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
  };
  const { mutate: renameSuhuf } = useRenameSuhuf(refreshWindows);

  const windowApps = {
    Suhuf: {
      route: suhufRoute,
      rename: (id, title) => renameSuhuf({ id, title }),
      contentQueryKey: (id) => ['suhuf', id],
    },
  } satisfies Record<string, WindowApp>;

  return { windowApps, refreshWindows };
}
