import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { Flex, IconButton } from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { ResourcesTrash } from './ResourcesTrash';
import { ResourcesOverview } from './ResourcesOverview';
import { LuMenu } from 'react-icons/lu';
import { useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import spacings from '@muminbook/web/ui/theme/spacings';

const breadcrumbHeight = 40;
const headerHeight =
  parseInt(spacings.space['navbar-height']) +
  breadcrumbHeight +
  parseInt(spacings.sizes['reading-view-switch-height']);
const sidebarWidth = spacings.space['sidebar-width'];

export const ExplorerSidebar = ({ overview }) => {
  const { getResourcePath, explorerPath } = useExplorerRoutes();
  const location = useLocation();
  const navigate = useNavigate();
  const { border } = useSemanticColors();
  const borderColor = border.subtle;

  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const sidebarHeight = `calc(100dvh - ${headerHeight}px - var(--app-bottom-bar-height, 0px))`;
  const currentPath = getResourcePath(location.pathname) || 'my-files';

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
        h={sidebarHeight}
        minH={sidebarHeight}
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
          <FileTree
            FolderContents={ResourceFolderContents}
            activePath={currentPath}
            onSelectFolder={(path) => navigate(explorerPath(path))}
          />
        </Flex>
      </Flex>
    </>
  );
};
