import { useContext } from 'react';
import { ExplorerBasePath, trimTrailingSlashes } from '../explorerBasePath';

export function useExplorerRoutes() {
  const basePath = useContext(ExplorerBasePath);

  function explorerPath(resourcePath = '') {
    return resourcePath ? `${basePath}/${resourcePath}` : basePath || '/';
  }

  function getResourcePath(pathname: string) {
    const path = trimTrailingSlashes(pathname);
    const lowerPath = path.toLowerCase();
    if (lowerPath === basePath.toLowerCase()) return '';
    return lowerPath.startsWith(`${basePath.toLowerCase()}/`)
      ? path.slice(basePath.length + 1)
      : path;
  }

  return { explorerPath, getResourcePath };
}
