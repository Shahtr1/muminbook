import { BooksTree } from '@muminbook/web/reading/components/BooksTree';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { suhufBookTreeAppearance } from '../../suhufIdentity';
import { SidebarBookIcon } from '../icons/SidebarBookIcon';

export const LibrarySidebarContent = () => {
  const { openFile, panels } = useSuhufWorkspaceContext();
  const activePanel = panels.find(({ active }) => active);

  return (
    <BooksTree
      showRoot={false}
      appearance={suhufBookTreeAppearance}
      bookIcon={SidebarBookIcon}
      activeBookId={
        activePanel?.fileType === 'reading' ? activePanel.source : undefined
      }
      onSelect={openFile}
    />
  );
};
