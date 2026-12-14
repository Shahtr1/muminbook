import { PlayerWindow } from '@muminbook/player';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePlayerWorkspace } from './hooks/usePlayerWorkspace';
import { playerRoute } from './playerPaths';

export function PlayerRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const { config, isSuccess, save, savePlaylist } = usePlayerWorkspace();
  const savedView = useRef<'browse' | 'now-playing'>(undefined);
  const params = new URLSearchParams(location.search);
  const nowPlaying = params.get('view') === 'now-playing';
  const queueOpen = params.has('queue');

  useEffect(() => {
    const view = nowPlaying ? 'now-playing' : 'browse';
    if (!isSuccess || savedView.current === view) return;
    const opening = savedView.current === undefined;
    savedView.current = view;
    save({ ...(opening && { open: true }), view });
  }, [isSuccess, nowPlaying, save]);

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
