import { BooksTree } from '@muminbook/web/reading/components/BooksTree';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufBookTreeAppearance } from '../../suhufIdentity';

export const LibrarySidebarContent = () => {
  const { openFile, panels } = useSuhufWorkspaceContext();
  const activePanel = panels.find(({ active }) => active);

  return (
    <BooksTree
      showRoot={false}
      appearance={suhufBookTreeAppearance}
      activeBookId={
        activePanel?.fileType === 'reading' ? activePanel.source : undefined
      }
      onSelect={openFile}
    />
  );
};
