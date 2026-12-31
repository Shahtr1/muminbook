import { explorerScrollbarClassName } from './scrollbar/ExplorerScrollbar';
import { useExplorerSidebarSections } from '../hooks/useExplorerSidebarSections';
import { useExplorerFileTreeAppearance } from '../hooks/useExplorerFileTreeAppearance';
import { Box, Flex, Separator } from '@chakra-ui/react';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';
import type { Resource } from '../files/types';
import { ResourcesOverview } from './ResourcesOverview';
import { ResourcesTrash } from './ResourcesTrash';

const sidebarScrollViewport = {
  className: explorerScrollbarClassName,
  overscrollBehaviorY: 'contain',
} as const;

export function ExplorerSidebar({
  desktopOpen,
  mobileOpen,
  onNavigate,
  onSelectFile,
  activeFileId,
  pinned,
}: {
  desktopOpen: boolean;
  mobileOpen: boolean;
  onNavigate: () => void;
  onSelectFile: (file: Resource, folderPath: string) => void;
  activeFileId?: string;
  pinned: Resource[];
}) {
  const { getResourcePath, explorerPath } = useExplorerRoutes();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { border, brand, surface, state } = useSemanticColors();
  const appearance = useExplorerFileTreeAppearance();
  const currentPath = getResourcePath(pathname);
  const atRoot = currentPath === 'my-files';
  const hasPinned = pinned.length > 0;
  const sections = useExplorerSidebarSections(hasPinned);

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
      <Flex ref={sections.area} direction="column" flex="1" minH={0}>
        {hasPinned && (
          <>
            <ScrollFade
              as="section"
              aria-label="Pinned folders"
              flexShrink={0}
              maxH={sections.limits && `${sections.limits.pinned}px`}
              viewportProps={{ ...sidebarScrollViewport, overflowX: 'hidden' }}
            >
              <Box ref={sections.pinned}>
                <ResourcesOverview
                  pinned={pinned}
                  activePath={decodeURIComponent(currentPath)}
                  onNavigate={onNavigate}
                />
              </Box>
            </ScrollFade>
            <Box ref={sections.divider} py={1} flexShrink={0}>
              <Separator borderColor={border.light} />
            </Box>
          </>
        )}
        <ScrollFade
          as="section"
          aria-label="Folder tree"
          flexShrink={0}
          maxH={sections.limits && `${sections.limits.folders}px`}
          viewportProps={sidebarScrollViewport}
        >
          <Box ref={sections.folders}>
            <FileTree
              FolderContents={ResourceFolderContents}
              activePath={currentPath}
              activeFileId={activeFileId}
              onSelectFile={onSelectFile}
              appearance={appearance}
              onSelectFolder={(path) => {
                navigate(explorerPath(path));
                onNavigate();
              }}
            />
          </Box>
        </ScrollFade>
        <Box ref={sections.footer} flexShrink={0}>
          <Box py={2}>
            <Box borderTopWidth="1px" borderColor={border.light} />
          </Box>
          <Flex
            asChild
            minH="36px"
            px={3}
            align="center"
            gap={2}
            rounded="sm"
            _hover={{ bg: state.hoverSurface }}
          >
            <Link to={explorerPath('books')}>
              <ReadingSVG dimensions="18px" activeColor={brand.primary} />
              Books
            </Link>
          </Flex>
        </Box>
      </Flex>
    </Flex>
  );
}
