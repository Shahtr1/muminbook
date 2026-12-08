import { Flex, IconButton } from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ResourcesTree } from '@/features/explorer/components/ResourcesTree';
import { ResourcesTrash } from '@/features/explorer/components/ResourcesTrash';
import { ResourcesOverview } from '@/features/explorer/components/ResourcesOverview';
import { LuMenu } from 'react-icons/lu';
import { useState } from 'react';
import { useReadingLayoutConfig } from '@/features/reading/hooks/useReadingLayoutConfig';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const ExplorerSidebar = ({ overview }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { border } = useSemanticColors();
  const borderColor = border.subtle;

  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const { sidebarWidth, totalHeaderOffset, breadcrumbHeight } =
    useReadingLayoutConfig();

  const currentPath =
    location.pathname.replace(/^\/reading\//, '') || 'my-files';

  return (
    <>
      <IconButton
        aria-label="Toggle Sidebar"
        onClick={toggleSidebar}
        position="fixed"
        left={isSidebarOpen ? sidebarWidth : '5px'}
        zIndex={10}
        size="xs"
        variant="ghost"
        borderRadius="sm"
      >
        <LuMenu fontSize="20px" />
      </IconButton>

      <Flex
        h={`calc(100dvh - ${totalHeaderOffset}px)`}
        minH={`calc(100dvh - ${totalHeaderOffset}px)`}
        top={`${breadcrumbHeight}px`}
        position="sticky"
        w={sidebarWidth}
        minW={sidebarWidth}
        maxW={sidebarWidth}
        p={2}
        borderRightWidth="1px"
        borderColor={borderColor}
        flexDir="column"
        zIndex={100}
        gap={2}
        ml={isSidebarOpen ? 0 : `-${sidebarWidth}`}
        transition="margin-left 0.3s ease-in-out"
      >
        <ResourcesTrash />
        <ResourcesOverview overview={overview} />
        <Flex overflow="auto" py={1}>
          <ResourcesTree
            activePath={currentPath}
            onSelect={(path) => navigate(`/reading/${path}`)}
          />
        </Flex>
      </Flex>
    </>
  );
};
