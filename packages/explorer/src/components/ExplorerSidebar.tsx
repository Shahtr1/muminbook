import { useExplorerFileTreeAppearance } from '../hooks/useExplorerFileTreeAppearance';
import { Box, Flex, Separator, Text } from '@chakra-ui/react';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import type { Resource } from '../types';
import { ResourcesOverview } from './ResourcesOverview';
import { ResourcesTrash } from './ResourcesTrash';

export function ExplorerSidebar({
  desktopOpen,
  mobileOpen,
  onNavigate,
  pinned,
}: {
  desktopOpen: boolean;
  mobileOpen: boolean;
  onNavigate: () => void;
  pinned: Resource[];
}) {
  const { getResourcePath, explorerPath } = useExplorerRoutes();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { border, surface, state } = useSemanticColors();
  const appearance = useExplorerFileTreeAppearance();
  const currentPath = getResourcePath(pathname);
  const atRoot = currentPath === 'my-files';

  return (
    <Flex
      as="nav"
      id="explorer-sidebar"
      aria-label="Explorer navigation"
      display={{
        base: mobileOpen ? 'flex' : 'none',
        lg: desktopOpen ? 'flex' : 'none',
      }}
      position={{ base: 'absolute', lg: 'relative' }}
      insetBlock={0}
      left={0}
      zIndex={{ base: 2, lg: 'auto' }}
      w={{ base: 'var(--explorer-mobile-sidebar-width)', lg: '210px' }}
      shrink={0}
      direction="column"
      bg={surface.base}
      borderInlineEndWidth="1px"
      borderColor={border.light}
      boxShadow={{ base: 'md', lg: 'none' }}
      p={2}
      gap={1}
    >
      <Flex
        asChild
        minH="36px"
        px={3}
        align="center"
        gap={2}
        rounded="sm"
        bg={atRoot ? surface.subtle : undefined}
        color={atRoot ? state.active : undefined}
        fontWeight={atRoot ? 'semibold' : 'regular'}
        _hover={{ bg: state.hoverSurface }}
      >
        <Link
          to={explorerPath('my-files')}
          aria-current={atRoot ? 'page' : undefined}
          onClick={onNavigate}
        >
          <FolderSVG dimensions="18px" />
          My Files
        </Link>
      </Flex>
      <ResourcesTrash onNavigate={onNavigate} />
      <Box borderTopWidth="1px" borderColor={border.light} my={2} />
      <Box minH={0} overflowY="auto" overscrollBehaviorY="contain">
        <Flex direction="column" gap={1}>
          <ResourcesOverview
            pinned={pinned}
            activePath={decodeURIComponent(currentPath)}
            onNavigate={onNavigate}
          />
          {pinned.length > 0 && <Separator borderColor={border.light} my={1} />}
          <Text px={3} mt={1} fontSize="xs" fontWeight="semibold">
            Folders
          </Text>
          <FileTree
            FolderContents={ResourceFolderContents}
            activePath={currentPath}
            showFiles={false}
            appearance={appearance}
            onSelectFolder={(path) => {
              navigate(explorerPath(path));
              onNavigate();
            }}
          />
        </Flex>
      </Box>
      <Box borderTopWidth="1px" borderColor={border.light} my={2} />
      <Flex
        asChild
        shrink={0}
        minH="36px"
        px={3}
        align="center"
        gap={2}
        rounded="sm"
        _hover={{ bg: state.hoverSurface }}
      >
        <Link to={explorerPath('books')}>
          <ReadingSVG dimensions="18px" activeColor="currentColor" />
          Books
        </Link>
      </Flex>
    </Flex>
  );
}
