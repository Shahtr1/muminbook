import { offlineSuhufTitle } from '@muminbook/suhuf';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getPageTitleFromPath } from '@/app/navigation/getPageTitleFromPath';
import { setNavigate } from '@/app/navigation/navigation.service';
import { useRemoveTrailingSlash } from '@/app/navigation/useRemoveTrailingSlash';
import { AppRoutes } from './routes';
import { isNativeApp } from './platform/platform';
import { useAndroidWidgetNavigation } from './platform/useAndroidWidgetNavigation';
import { getPublicPage } from './seo/publicPages';
import { usePrepareAndroidOfflineBooks } from './suhuf/useAndroidOfflineBooks';
import { androidSuhufDownloadsPath } from './suhuf/androidSuhufPaths';

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  const location = useLocation();
  useRemoveTrailingSlash();
  usePrepareAndroidOfflineBooks();
  useAndroidWidgetNavigation();

  const publicPage = isNativeApp ? undefined : getPublicPage(location.pathname);
  const title =
    location.pathname === androidSuhufDownloadsPath
      ? offlineSuhufTitle
      : (publicPage?.title ?? getPageTitleFromPath(location.pathname));
  useEffect(() => {
    document.title = title;
  }, [title]);

  return <AppRoutes />;
}

export default App;
