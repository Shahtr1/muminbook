import {
  createSadaCatalog,
  sadaName,
  SadaDownloadSettings,
  SadaWindow,
  type SadaDownloads,
} from '@muminbook/sada';
import { maxWindowTabs, windowTabLimitMessage } from '@muminbook/core';
import { Loader } from '@muminbook/web/ui/Loader';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  loadQuranChapterAudio,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import {
  Navigate,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router-dom';
import type { WindowOutletContext } from '../windows/types';
import { useSadaWorkspace } from './hooks/useSadaWorkspace';
import {
  androidSadaDownloadsPath,
  sadaRoute,
  sadaWindowPath,
} from './sadaPaths';
import { useWindows } from '../windows/hooks/useWindows';
import { getPreviousNonWindowPath } from '../navigation/updateNavigationPath';
import { isAndroidApp } from '../platform/platform';
import { useOnline } from '../platform/useOnline';
import { useAndroidSadaDownloads } from './useAndroidSadaDownloads';
import { androidSavedAudio, loadDownloadStatus } from './androidDownloads';
import {
  loadAndroidSadaText,
  useOfflineSadaEditionKey,
} from './androidSadaText';

export function SadaRoute() {
  return isAndroidApp ? <AndroidSada /> : <OnlineSada />;
}

function AndroidSada() {
  const online = useOnline();
  const { downloads } = useAndroidSadaDownloads(online);
  const header = useOutletContext<WindowOutletContext | null>()
    ?.headerEndActionsSlot;
  return online ? (
    <>
      {header &&
        createPortal(<SadaDownloadSettings downloads={downloads} />, header)}
      <OnlineSada downloads={downloads} />
    </>
  ) : (
    <Navigate to={androidSadaDownloadsPath} replace />
  );
}

function OnlineSada({ downloads }: { downloads?: SadaDownloads }) {
  const location = useLocation();
  const queryClient = useQueryClient();
  const reciters = useQuery(quranRecitationCatalog);
  const enableDownloads = Boolean(downloads);
  const offlineEditionKey = useOfflineSadaEditionKey();
  const catalog = useMemo(
    () =>
      createSadaCatalog(reciters.data ?? [], async (recordingSetId, surah) => {
        const status = enableDownloads
          ? await loadDownloadStatus().catch(() => undefined)
          : undefined;
        return (
          androidSavedAudio(status?.[`${recordingSetId}:${surah}`]) ??
          loadQuranChapterAudio(queryClient, { recordingSetId, surah })
        );
      }),
    [reciters.data, queryClient, enableDownloads]
  );

  const navigate = useNavigate();
  const toast = useXToast();
  const { windows, isPending: windowsPending } = useWindows();
  const { config, isPending, isSuccess, save, savePlaylist } =
    useSadaWorkspace();
  const restoringView = location.state?.restoreSadaView === true;
  const savedView = useRef<'browse' | 'now-playing'>(undefined);
  const params = new URLSearchParams(location.search);
  const requestedReciter = params.get('reciter');
  const appliedReciterLink = useRef<string>(undefined);
  const nowPlaying = params.get('view') === 'now-playing';
  const [listIntent, setListIntent] = useState<{
    locationKey: string;
    open: boolean;
  }>();
  if (listIntent && listIntent.locationKey !== location.key)
    setListIntent(undefined);
  const listOpen =
    listIntent?.locationKey === location.key
      ? listIntent.open
      : params.has('list');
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

  useEffect(() => {
    if (
      !requestedReciter ||
      windowsPending ||
      !isSuccess ||
      atWindowLimit ||
      !reciters.data ||
      appliedReciterLink.current === location.key
    )
      return;
    appliedReciterLink.current = location.key;
    const reciter = reciters.data.find(({ id }) => id === requestedReciter);
    if (reciter)
      save({ category: 'Reciters', reciter: reciter.id, search: '' });
    const next = new URLSearchParams(location.search);
    next.delete('reciter');
    void navigate(
      { pathname: sadaRoute, search: next.toString() },
      { replace: true }
    );
  }, [
    requestedReciter,
    windowsPending,
    isSuccess,
    atWindowLimit,
    reciters.data,
    location.key,
    location.search,
    navigate,
    save,
  ]);

  function changeOverlay(key: 'view' | 'list', open: boolean) {
    if ((key === 'list' ? listOpen : params.has(key)) === open) return;
    if (key === 'list') setListIntent({ locationKey: location.key, open });
    if (!open && params.has(key) && location.state?.sadaOverlay === key) {
      void navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    if (key === 'view' && !listOpen) next.delete('list');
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
    return isAndroidApp ? (
      <Navigate to={androidSadaDownloadsPath} replace />
    ) : (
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
      downloads={downloads}
      offlineText={
        enableDownloads
          ? (set, surah) => loadAndroidSadaText(queryClient, true, set, surah)
          : undefined
      }
      allowOnlineText={enableDownloads}
      offlineEditionKey={offlineEditionKey}
      nowPlaying={nowPlaying}
      listOpen={listOpen}
      workspace={config}
      onWorkspaceChange={save}
      onSavePlaylist={savePlaylist}
      onViewChange={(open) => changeOverlay('view', open)}
      onListChange={(open) => changeOverlay('list', open)}
    />
  );
}
