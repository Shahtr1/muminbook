import { BooksTree } from '@muminbook/web/reading/components/BooksTree';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';

export const LibrarySidebarContent = () => {
  const { openFile } = useSuhufWorkspaceContext();

  return <BooksTree onSelect={openFile} />;
};
