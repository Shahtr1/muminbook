import { sadaName, SadaWindow, type SadaDownloads } from '@muminbook/sada';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Navigate } from 'react-router-dom';
import { isAndroidApp } from '../../../platform/platform';
import { useSadaOnlineCatalog } from '../hooks/useSadaOnlineCatalog';
import { useSadaWindowRoute } from '../hooks/useSadaWindowRoute';
import { androidSadaDownloadsPath, sadaWindowPath } from '../sadaPaths';

export function OnlineSadaWindow({ downloads }: { downloads?: SadaDownloads }) {
  const enableDownloads = Boolean(downloads);
  const { catalog, reciters, offlineEditionKey, offlineText } =
    useSadaOnlineCatalog(enableDownloads);
  const {
    config,
    save,
    savePlaylist,
    restoringView,
    nowPlaying,
    listOpen,
    changeOverlay,
    pending,
  } = useSadaWindowRoute(reciters.data);

  if (pending || reciters.isPending) {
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
      offlineText={offlineText}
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
