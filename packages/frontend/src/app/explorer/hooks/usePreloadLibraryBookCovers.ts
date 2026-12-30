import { preloadBookCovers } from '@muminbook/explorer';
import { useEffect } from 'react';
import { matchPath } from 'react-router-dom';

export function usePreloadLibraryBookCovers(
  pathname: string,
  basePath: string
) {
  useEffect(() => {
    if (
      matchPath(basePath, pathname) ||
      matchPath(`${basePath}/books`, pathname)
    ) {
      preloadBookCovers();
    }
  }, [pathname, basePath]);
}
