import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { maxWindowTabs, windowTabLimitMessage } from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import useAuth from '@/features/auth/useAuth';
import { windowsQueryKey } from '@/app/windows/window.service';
import type { WorkspaceWindow } from '@/app/windows/types';
import { sadaRoute, sadaWindowPath } from '../sadaPaths';
import { sadaWorkspaceOptions } from './useSadaWorkspace';

export function useOpenSada() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { user } = useAuth();
  const toast = useXToast();

  return () => {
    if (!user || matchPath(sadaRoute, pathname)) return;
    const workspace = client.getQueryData(
      sadaWorkspaceOptions(user._id).queryKey
    );
    const windows = client.getQueryData<WorkspaceWindow[]>(windowsQueryKey);
    if (
      workspace &&
      !workspace.open &&
      (windows?.length ?? 0) >= maxWindowTabs
    ) {
      toast.error({ message: windowTabLimitMessage });
      return;
    }
    void navigate(
      sadaWindowPath(workspace?.view),
      workspace ? undefined : { state: { restoreSadaView: true } }
    );
  };
}
