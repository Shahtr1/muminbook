import { Flex } from '@chakra-ui/react';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { LibraryHeadingIcon } from '../icons/LibraryHeadingIcon';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { WorkspaceSidebarHeading } from './WorkspaceSidebarHeading';
import { WorkspaceSidebarSearch } from './WorkspaceSidebarSearch';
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
  const [search, setSearch] = useState<string>();
  return (
    <>
      <WorkspaceSidebarSearch
        label="Search Library"
        closeLabel="Close library search"
        value={search}
        onChange={setSearch}
        renderHeading={(searchButton) => (
          <WorkspaceSidebarHeading
            title="Library"
            icon={<LibraryHeadingIcon />}
            actions={<Flex ms="auto">{searchButton}</Flex>}
          />
        )}
      />
      <ScrollFade
        flex="1"
        viewportProps={{
          className: suhufScrollbarClassName,
          overflowX: 'hidden',
          overscrollBehaviorY: 'contain',
          pe: 1,
        }}
      >
        <BooksTree
          search={search}
          showRoot={false}
          appearance={suhufBookTreeAppearance}
          bookIcon={SidebarBookIcon}
          activeBookId={activeBookId}
          onSelect={(source) => {
            onSelect(source);
            setSearch(undefined);
          }}
        />
      </ScrollFade>
    </>
  );
}
