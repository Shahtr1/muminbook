import type { ReactNode } from 'react';
import { ExplorerBasePath } from './explorerBasePath';

export function ExplorerRoutesProvider({
  basePath,
  children,
}: {
  basePath: string;
  children: ReactNode;
}) {
  return (
    <ExplorerBasePath.Provider value={basePath.replace(/\/+$/, '')}>
      {children}
    </ExplorerBasePath.Provider>
  );
}
