import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import useAuth from '@/features/auth/useAuth';
import { sadaRoute, sadaWindowPath } from '../sadaPaths';
import { sadaWorkspaceOptions } from './useSadaWorkspace';

export function useOpenSada() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { user } = useAuth();

  return () => {
    if (!user || matchPath(sadaRoute, pathname)) return;
    const workspace = client.getQueryData(
      sadaWorkspaceOptions(user._id).queryKey
    );
    void navigate(
      sadaWindowPath(workspace?.view),
      workspace ? undefined : { state: { restoreSadaView: true } }
    );
  };
}
