import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { ExplorerBasePath, trimTrailingSlashes } from './explorerBasePath';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import type { ResponsiveAction } from '@muminbook/web/ui/ResponsiveActionBar';

export type ExplorerBookDownloads = {
  books: readonly { source: string; label: string }[];
  actions: (
    book: Pick<BookCatalogEntry, 'uuid' | 'label' | 'readingStatus'>
  ) => ResponsiveAction[];
};

type ExplorerOpenActions = {
  onOpenBook?: (source: string, name: string) => void;
  onOpenFile?: (id: string, name: string) => void;
  accountId?: string;
  bookDownloads?: ExplorerBookDownloads;
};
const ExplorerOpenContext = createContext<ExplorerOpenActions>({});
export const useExplorerOpenActions = () => useContext(ExplorerOpenContext);

export function ExplorerRoutesProvider({
  basePath,
  children,
  onOpenBook,
  onOpenFile,
  accountId,
  bookDownloads,
}: {
  basePath: string;
  children: ReactNode;
} & ExplorerOpenActions) {
  return (
    <ExplorerBasePath.Provider value={trimTrailingSlashes(basePath)}>
      <ExplorerOpenContext.Provider
        value={{ onOpenBook, onOpenFile, accountId, bookDownloads }}
      >
        {children}
      </ExplorerOpenContext.Provider>
    </ExplorerBasePath.Provider>
  );
}
