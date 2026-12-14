import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import useAuth, { AUTH } from '@/features/auth/useAuth';
import type { User } from '@/features/account/types';
import { useRef } from 'react';
import { playerRoute, playerWindowPath } from '../playerPaths';
import { playerWorkspaceOptions } from './usePlayerWorkspace';

export function useOpenPlayer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { user } = useAuth();
  const opening = useRef(false);

  return async () => {
    if (!user || opening.current || matchPath(playerRoute, pathname)) return;
    opening.current = true;
    let path = playerRoute;
    try {
      const workspace = await client.ensureQueryData(
        playerWorkspaceOptions(user._id)
      );
      path = playerWindowPath(workspace.view);
    } catch {
      // The simulating player can open on Browse if settings are unavailable.
    } finally {
      opening.current = false;
    }
    if (client.getQueryData<User>([AUTH])?._id === user._id)
      void navigate(path);
  };
}
