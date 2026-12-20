import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { ExplorerBasePath, trimTrailingSlashes } from './explorerBasePath';

type ExplorerOpenActions = {
  onOpenBook?: (source: string, name: string) => void;
  onOpenFile?: (id: string, name: string) => void;
};
const ExplorerOpenContext = createContext<ExplorerOpenActions>({});
export const useExplorerOpenActions = () => useContext(ExplorerOpenContext);

export function ExplorerRoutesProvider({
  basePath,
  children,
  onOpenBook,
  onOpenFile,
}: {
  basePath: string;
  children: ReactNode;
} & ExplorerOpenActions) {
  return (
    <ExplorerBasePath.Provider value={trimTrailingSlashes(basePath)}>
      <ExplorerOpenContext.Provider value={{ onOpenBook, onOpenFile }}>
        {children}
      </ExplorerOpenContext.Provider>
    </ExplorerBasePath.Provider>
  );
}
