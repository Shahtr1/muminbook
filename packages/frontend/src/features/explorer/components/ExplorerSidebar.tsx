import { Flex, IconButton } from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ResourcesTree } from '@/features/explorer/components/ResourcesTree';
import { ResourcesTrash } from '@/features/explorer/components/ResourcesTrash';
import { ResourcesOverview } from '@/features/explorer/components/ResourcesOverview';
import { LuMenu } from 'react-icons/lu';
import { useState } from 'react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import spacings from '@/ui/theme/spacings';

const breadcrumbHeight = 40;
const headerHeight =
  parseInt(spacings.space['navbar-height']) +
  breadcrumbHeight +
  parseInt(spacings.sizes['reading-view-switch-height']);
const sidebarWidth = spacings.space['sidebar-width'];

export const ExplorerSidebar = ({ overview, additionalHeaderHeight = 0 }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { border } = useSemanticColors();
  const borderColor = border.subtle;

  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const totalHeaderOffset = headerHeight + additionalHeaderHeight;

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
        <LuMenu size={20} />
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
