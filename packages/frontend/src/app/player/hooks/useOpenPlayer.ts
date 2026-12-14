import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import useAuth from '@/features/auth/useAuth';
import { playerRoute, playerWindowPath } from '../playerPaths';
import { playerWorkspaceOptions } from './usePlayerWorkspace';

export function useOpenPlayer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { user } = useAuth();

  return () => {
    if (!user || matchPath(playerRoute, pathname)) return;
    const workspace = client.getQueryData(
      playerWorkspaceOptions(user._id).queryKey
    );
    void navigate(
      playerWindowPath(workspace?.view),
      workspace ? undefined : { state: { restorePlayerView: true } }
    );
  };
}
