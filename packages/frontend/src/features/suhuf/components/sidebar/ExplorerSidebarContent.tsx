import { Flex } from '@chakra-ui/react';
import { ReadingsTree } from '@/features/reading/components/ReadingsTree';
import { ResourcesTree } from '@/features/explorer/components/ResourcesTree';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';

export const ExplorerSidebarContent = () => {
  const { openFile } = useSuhufWorkspaceContext();

  return (
    <Flex flexDir="column">
      <ReadingsTree
        onSelect={(source) => {
          openFile(source);
        }}
      />

      <ResourcesTree
        onSelect={(path) => {
          console.log('path', path);
        }}
        windowMode
      />
    </Flex>
  );
};
