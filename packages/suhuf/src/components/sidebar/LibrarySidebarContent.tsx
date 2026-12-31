import { Flex } from '@chakra-ui/react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useState } from 'react';
import { BooksTree } from '@muminbook/web/reading/components/BooksTree';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { suhufBookTreeAppearance } from '../../suhufIdentity';
import { SidebarBookIcon } from '../icons/SidebarBookIcon';

export const LibrarySidebarContent = () => {
  const { openFile, panels } = useSuhufWorkspaceContext();
  const activePanel = panels.find(({ active }) => active);
  return (
    <SuhufLibraryBooks
      activeBookId={
        activePanel?.fileType === 'reading' ? activePanel.source : undefined
      }
      onSelect={openFile}
    />
  );
};

export function SuhufLibraryBooks({
  activeBookId,
  onSelect,
}: {
  activeBookId?: string;
  onSelect: (source: string) => void;
}) {
  const [search, setSearch] = useState('');
  return (
    <Flex direction="column" gap="2" minW={0}>
      <XSearch
        size="xs"
        placeholder="Search books"
        inputAriaLabel="Search books"
        value={search}
        onChange={setSearch}
      />
      <BooksTree
        search={search}
        showRoot={false}
        appearance={suhufBookTreeAppearance}
        bookIcon={SidebarBookIcon}
        activeBookId={activeBookId}
        onSelect={onSelect}
      />
    </Flex>
  );
}
