import { createSadaCatalog, sadaName, SadaWindow } from '@muminbook/sada';
import { Loader } from '@muminbook/web/ui/Loader';
import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  loadQuranChapterAudio,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSadaWorkspace } from './hooks/useSadaWorkspace';
import { sadaRoute, sadaWindowPath } from './sadaPaths';

export function SadaRoute() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const reciters = useQuery(quranRecitationCatalog);
  const catalog = useMemo(
    () =>
      createSadaCatalog(reciters.data ?? [], (recordingSetId, surah) =>
        loadQuranChapterAudio(queryClient, { recordingSetId, surah })
      ),
    [reciters.data, queryClient]
  );

  const navigate = useNavigate();
  const { config, isPending, isSuccess, save, savePlaylist } =
    useSadaWorkspace();
  const restoringView = location.state?.restoreSadaView === true;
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
    if (!open && location.state?.sadaOverlay === key) {
      void navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    if (open) next.set(key, key === 'view' ? 'now-playing' : '1');
    else next.delete(key);
    void navigate(
      { pathname: sadaRoute, search: next.toString() },
      {
        replace: !open,
        state: open ? { sadaOverlay: key } : undefined,
      }
    );
  }

  if (isPending || reciters.isPending) {
    return <Loader role="status" aria-label={`Loading ${sadaName}`} />;
  }

  if (reciters.isError && !reciters.data)
    return <SomethingWentWrong onRetry={() => void reciters.refetch()} />;

  if (restoringView) {
    return <Navigate to={sadaWindowPath(config.view)} replace />;
  }

  return (
    <SadaWindow
      catalog={catalog}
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
