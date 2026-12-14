import { playerName, PlayerWindow } from '@muminbook/player';
import { Loader } from '@muminbook/web/ui/Loader';
import { useEffect, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { usePlayerWorkspace } from './hooks/usePlayerWorkspace';
import { playerRoute, playerWindowPath } from './playerPaths';

export function PlayerRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const { config, isPending, isSuccess, save, savePlaylist } =
    usePlayerWorkspace();
  const restoringView = location.state?.restorePlayerView === true;
  const savedView = useRef<'browse' | 'now-playing'>(undefined);
  const params = new URLSearchParams(location.search);
  const nowPlaying = params.get('view') === 'now-playing';
  const queueOpen = params.has('queue');

  useEffect(() => {
    const view = nowPlaying ? 'now-playing' : 'browse';
    if (restoringView || !isSuccess || savedView.current === view) return;
    const opening = savedView.current === undefined;
    savedView.current = view;
    save({ ...(opening && { open: true }), view });
  }, [isSuccess, nowPlaying, restoringView, save]);

  function changeOverlay(key: 'view' | 'queue', open: boolean) {
    if (params.has(key) === open) return;
    if (!open && location.state?.playerOverlay === key) {
      void navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    if (open) next.set(key, key === 'view' ? 'now-playing' : '1');
    else next.delete(key);
    void navigate(
      { pathname: playerRoute, search: next.toString() },
      {
        replace: !open,
        state: open ? { playerOverlay: key } : undefined,
      }
    );
  }

  if (isPending) {
    return <Loader role="status" aria-label={`Loading ${playerName}`} />;
  }

  if (restoringView) {
    return <Navigate to={playerWindowPath(config.view)} replace />;
  }

  return (
    <PlayerWindow
      nowPlaying={nowPlaying}
      queueOpen={queueOpen}
      workspace={config}
      onWorkspaceChange={save}
      onSavePlaylist={savePlaylist}
      onViewChange={(open) => changeOverlay('view', open)}
      onQueueChange={(open) => changeOverlay('queue', open)}
    />
  );
}
