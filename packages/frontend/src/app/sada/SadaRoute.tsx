import { createSadaCatalog, sadaName, SadaWindow } from '@muminbook/sada';
import { maxWindowTabs, windowTabLimitMessage } from '@muminbook/core';
import { Loader } from '@muminbook/web/ui/Loader';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  loadQuranChapterAudio,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSadaWorkspace } from './hooks/useSadaWorkspace';
import { sadaRoute, sadaWindowPath } from './sadaPaths';
import { useWindows } from '../windows/hooks/useWindows';
import { getPreviousNonWindowPath } from '../navigation/updateNavigationPath';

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
  const toast = useXToast();
  const { windows, isPending: windowsPending } = useWindows();
  const { config, isPending, isSuccess, save, savePlaylist } =
    useSadaWorkspace();
  const restoringView = location.state?.restoreSadaView === true;
  const savedView = useRef<'browse' | 'now-playing'>(undefined);
  const params = new URLSearchParams(location.search);
  const nowPlaying = params.get('view') === 'now-playing';
  const [queueIntent, setQueueIntent] = useState<{
    locationKey: string;
    open: boolean;
  }>();
  if (queueIntent && queueIntent.locationKey !== location.key)
    setQueueIntent(undefined);
  const queueOpen =
    queueIntent?.locationKey === location.key
      ? queueIntent.open
      : params.has('queue');
  const atWindowLimit =
    isSuccess && !config.open && windows.length >= maxWindowTabs;

  useEffect(() => {
    if (atWindowLimit) {
      const redirect = window.setTimeout(() => {
        toast.error({ message: windowTabLimitMessage });
        void navigate(getPreviousNonWindowPath(), { replace: true });
      }, 0);
      return () => window.clearTimeout(redirect);
    }
    const view = nowPlaying ? 'now-playing' : 'browse';
    if (
      windowsPending ||
      restoringView ||
      !isSuccess ||
      savedView.current === view
    )
      return;
    const opening = savedView.current === undefined;
    savedView.current = view;
    save({ ...(opening && { open: true }), view }, () => {
      void navigate(getPreviousNonWindowPath(), { replace: true });
    });
  }, [
    atWindowLimit,
    isSuccess,
    navigate,
    nowPlaying,
    restoringView,
    save,
    toast,
    windowsPending,
  ]);

  function changeOverlay(key: 'view' | 'queue', open: boolean) {
    if ((key === 'queue' ? queueOpen : params.has(key)) === open) return;
    if (key === 'queue') setQueueIntent({ locationKey: location.key, open });
    if (!open && params.has(key) && location.state?.sadaOverlay === key) {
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

  if (isPending || reciters.isPending || windowsPending || atWindowLimit) {
    return <Loader role="status" aria-label={`Loading ${sadaName}`} />;
  }

  if (reciters.isError && !reciters.data)
    return (
      <SomethingWentWrong
        retryTarget="page"
        onRetry={() => void reciters.refetch()}
      />
    );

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
