import type { ReactNode } from 'react';
import { ExplorerBasePath, trimTrailingSlashes } from './explorerBasePath';

export function ExplorerRoutesProvider({
  basePath,
  children,
}: {
  basePath: string;
  children: ReactNode;
}) {
  return (
    <ExplorerBasePath.Provider value={trimTrailingSlashes(basePath)}>
      {children}
    </ExplorerBasePath.Provider>
  );
}
