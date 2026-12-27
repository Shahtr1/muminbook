import { offlineSuhufTitle } from '@muminbook/suhuf';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getPageTitleFromPath } from '@/app/navigation/getPageTitleFromPath';
import { setNavigate } from '@/app/navigation/navigation.service';
import { useRemoveTrailingSlash } from '@/app/navigation/useRemoveTrailingSlash';
import { AppRoutes } from './routes';
import { isAndroidApp, isNativeApp } from './platform/platform';
import {
  opensQiblaAtLaunch,
  useAndroidWidgetNavigation,
} from './platform/useAndroidWidgetNavigation';
import { AndroidQiblaDialog } from '@/features/dashboard/AndroidQiblaDialog';
import { AndroidQiblaContext } from '@/features/dashboard/hooks/useOpenAndroidQibla';
import { getPublicPage } from './seo/publicPages';
import { usePrepareAndroidOfflineBooks } from './suhuf/useAndroidOfflineBooks';
import { androidSuhufDownloadsPath } from './suhuf/androidSuhufPaths';
import {
  androidDownloadStatusKey,
  onAndroidDownloadsCancelled,
} from './sada/androidDownloads';

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  const location = useLocation();
  useRemoveTrailingSlash();
  usePrepareAndroidOfflineBooks();
  const client = useQueryClient();
  useEffect(() => {
    if (!isAndroidApp) return;
    const listener = onAndroidDownloadsCancelled(() => {
      void client.invalidateQueries({ queryKey: androidDownloadStatusKey });
    });
    void listener.catch(() => {});
    return () => {
      void listener.then((handle) => handle.remove()).catch(() => {});
    };
  }, [client]);
  const [qiblaOpen, setQiblaOpen] = useState(opensQiblaAtLaunch);
  const openQibla = () => setQiblaOpen(true);
  useAndroidWidgetNavigation(openQibla);

  const publicPage = isNativeApp ? undefined : getPublicPage(location.pathname);
  const title =
    location.pathname === androidSuhufDownloadsPath
      ? offlineSuhufTitle
      : (publicPage?.title ?? getPageTitleFromPath(location.pathname));
  useEffect(() => {
    document.title = title;
  }, [title]);

  return isAndroidApp ? (
    <AndroidQiblaContext.Provider value={openQibla}>
      <AppRoutes />
      {qiblaOpen && <AndroidQiblaDialog onClose={() => setQiblaOpen(false)} />}
    </AndroidQiblaContext.Provider>
  ) : (
    <AppRoutes />
  );
}

export default App;
