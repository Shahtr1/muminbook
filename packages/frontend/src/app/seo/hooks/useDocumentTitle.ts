import { offlineSuhufTitle } from '@muminbook/suhuf';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getPageTitleFromPath } from '../../navigation/getPageTitleFromPath';
import { isNativeApp } from '../../platform/platform';
import { androidSuhufDownloadsPath } from '../../window-apps/suhuf/androidSuhufPaths';
import { getPublicPage } from '../publicPages';

export function useDocumentTitle() {
  const { pathname } = useLocation();
  const publicPage = isNativeApp ? undefined : getPublicPage(pathname);
  const title =
    pathname === androidSuhufDownloadsPath
      ? offlineSuhufTitle
      : (publicPage?.title ?? getPageTitleFromPath(pathname));

  useEffect(() => {
    document.title = title;
  }, [title]);
}
