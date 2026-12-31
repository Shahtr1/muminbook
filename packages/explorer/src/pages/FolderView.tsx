import { createNameSearch } from '@muminbook/core';
import { explorerScrollbarClassName } from '../components/scrollbar/ExplorerScrollbar';
import { useExplorerOpenActions } from '../routing/ExplorerRoutesProvider';
import { Alert, Box, Button, chakra, Flex, Grid, Text } from '@chakra-ui/react';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { Loader } from '@muminbook/web/ui/Loader';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { LuFolderOpen, LuStar, LuUsers } from 'react-icons/lu';
import { ExplorerDetails } from '../components/ExplorerDetails';
import {
  ExplorerResourceRow,
  ExplorerListHeader,
} from '../components/ExplorerResourceRow';
import { ExplorerSidebar } from '../components/ExplorerSidebar';
import RenameResourceModal from '../components/RenameResourceModal';
import TransferResourceModal from '../components/TransferResourceModal';
import {
  ExplorerToolbar,
  type ExplorerSort,
} from '../components/toolbar/ExplorerToolbar';
import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';
import { useOverviewResource } from '../hooks/useOverviewResource';
import { useAccessTracker } from '../hooks/useAccessTracker';
import { useMoveToTrashResource } from '../hooks/trash/useMoveToTrashResource';
import { useRestoreFromTrashResource } from '../hooks/trash/useRestoreFromTrashResource';
import { useDeleteResource } from '../hooks/trash/useDeleteResource';
import type {
  ExplorerView,
  Resource,
  ResourceActions,
  ResourceItemData,
} from '../files/types';

const categories = [
  { value: 'all', label: 'All files', icon: LuFolderOpen },
  { value: 'favorites', label: 'Favorites', icon: LuStar },
  { value: 'shared', label: 'Shared', icon: LuUsers },
] as const;

function resourceLocation(path: string) {
  return path
    .split('/')
    .filter(Boolean)
    .map((part, index) =>
      index === 0 && part === 'my-files' ? 'My Files' : part
    )
    .join(' / ');
}

export const FolderView = ({
  folderPath,
  resources,
  isPending,
  isError,
  isTrashView = false,
}: {
  folderPath: string;
  resources: Resource[];
  isPending: boolean;
  isError: boolean;
  isTrashView?: boolean;
}) => {
  const { explorerPath } = useExplorerRoutes();
  const { onOpenFile } = useExplorerOpenActions();
  const navigate = useNavigate();
  const { state: navigationState } = useLocation();
  const [searchParams] = useSearchParams();

  const { confirm } = useModal();

  const { mutate: trashResource } = useMoveToTrashResource();
  const { mutate: restoreResource } = useRestoreFromTrashResource();
  const { mutate: deleteResource } = useDeleteResource();

  const [selectedResource, setSelectedResource] =
    useState<ResourceItemData | null>(null);
  const [transferMode, setTransferMode] = useState<'copy' | 'move' | null>(
    null
  );

  const handleMoveToTrash = async (resource: ResourceItemData) => {
    if (!resource._id) return;
    const ok = await confirm({
      title: 'Move to Trash',
      body: 'Are you sure you want to move it to trash?',
      yesLabel: 'Yes',
      yesVariant: 'danger',
    });

    if (ok) {
      trashResource(resource._id);
    }
  };

  const handleRestore = async (resource: ResourceItemData) => {
    if (!resource._id || !resource.path) return;
    const ok = await confirm({
      title: 'Restore Resource',
      body: 'Do you want to restore this resource?',
      yesLabel: 'Restore',
    });

    if (ok) {
      restoreResource({
        id: resource._id,
        path: resource.path,
      });
    }
  };

  const handleDelete = async (resource: ResourceItemData) => {
    if (!resource._id) return;
    const ok = await confirm({
      title: 'Delete Permanently',
      body: 'This action will permanently delete the resource.',
      yesLabel: 'Delete',
      yesVariant: 'danger',
    });

    if (ok) {
      deleteResource(resource._id);
    }
  };

  const commonHandlers: Required<ResourceActions> = {
    onRename: setSelectedResource,
    onMove: (r) => {
      setSelectedResource(r);
      setTransferMode('move');
    },
    onCopy: (r) => {
      setSelectedResource(r);
      setTransferMode('copy');
    },
    onMoveToTrash: handleMoveToTrash,
    onRestore: handleRestore,
    onDelete: handleDelete,
  };

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [sort, setSort] = useState<ExplorerSort>('default');
  const [view, setView] = useState<ExplorerView>('content');
  const [category, setCategory] =
    useState<(typeof categories)[number]['value']>('all');
  const [selection, setSelection] = useState<
    { folder: string; id: string } | undefined
  >(() => {
    const id = navigationState?.selectedFileId;
    return typeof id === 'string' ? { folder: folderPath, id } : undefined;
  });
  const { border, surface, state, icon, text } = useSemanticColors();
  const { overview } = useOverviewResource();
  const { updateAccessedAt } = useAccessTracker();
  const query = searchParams.get('q')?.trim() ?? '';
  const atRoot = folderPath === 'my-files';
  const showCategories = atRoot && !query;
  const activeCategory = showCategories
    ? categories.find(({ value }) => value === category)
    : undefined;
  const title = atRoot
    ? 'My Files'
    : folderPath === 'trash'
      ? 'Recycle Bin'
      : decodeURIComponent(folderPath.split('/').at(-1) ?? '');
  const pinned = overview.pinned.filter((item) => item.path !== 'my-files');
  const quickAccess = [
    ...new Map(
      [
        ...pinned,
        ...overview.quickAccess,
        ...resources.filter(
          (item) => item.type === 'folder' && item.name !== 'lost+found'
        ),
      ].map((item) => [item._id, item])
    ).values(),
  ].slice(0, 8);
  const showQuickAccess = showCategories && quickAccess.length > 0;
  const pinnedIds = new Set(pinned.map((item) => item._id));
  const recentById = new Map(
    [...pinned, ...overview.quickAccess].map((item) => [
      item._id,
      item.accessedAt,
    ])
  );
  const search = createNameSearch(query);
  const listedResources = resources
    .map((item) => ({
      ...item,
      accessedAt: item.accessedAt ?? recentById.get(item._id),
    }))
    .filter((resource) => {
      if (
        resource.type === 'folder' &&
        resource.name === 'lost+found' &&
        resource.empty
      )
        return false;
      if (query)
        return search.matches(resource.name, resource.path, resource.type);
      if (showCategories && category === 'favorites') return false;
      return true;
    });
  if (sort !== 'default') {
    listedResources.sort(
      (first, second) =>
        (sort === 'type' ? first.type.localeCompare(second.type) : 0) ||
        first.name.localeCompare(second.name)
    );
  }
  const selected =
    selection?.folder === folderPath
      ? listedResources.find(({ _id }) => _id === selection.id)
      : undefined;
  const count = listedResources.length;

  const closeSidebar = () => setMobileSidebarOpen(false);
  const selectTreeFile = (file: Resource, parentPath: string) => {
    if (onOpenFile) {
      closeSidebar();
      onOpenFile(file._id, file.name);
      return;
    }
    if (parentPath === 'my-files' && category === 'favorites')
      setCategory('all');
    setSelection({ folder: parentPath, id: file._id });
    if (parentPath !== folderPath || searchParams.has('q')) {
      navigate(explorerPath(parentPath), {
        state: { selectedFileId: file._id },
      });
    }
    closeSidebar();
  };
  const openFolder = (resource: Resource, path?: string) => {
    if (resource.type === 'file') {
      if (!isTrashView) onOpenFile?.(resource._id, resource.name);
      return;
    }
    if (!isTrashView && resource.name !== 'lost+found')
      updateAccessedAt(resource._id);
    navigate(
      explorerPath(
        path ?? `${folderPath}/${encodeURIComponent(resource.name)}`
      ),
      isTrashView ? { state: { originalPath: resource.path } } : undefined
    );
  };

  return (
    <Flex
      direction="column"
      w="full"
      minW={0}
      h="calc(100dvh - var(--chakra-sizes-navbar-height) - var(--app-bottom-bar-height, 0px))"
      fontSize="sm"
      color={text.primary}
    >
      <ExplorerToolbar
        folderPath={folderPath}
        title={title}
        isTrashView={isTrashView}
        desktopSidebarOpen={desktopSidebarOpen}
        mobileSidebarOpen={mobileSidebarOpen}
        detailsOpen={detailsOpen}
        sort={sort}
        view={view}
        onSort={setSort}
        onViewChange={setView}
        onToggleDetails={() => setDetailsOpen((value) => !value)}
        onToggleSidebar={(viewport) => {
          const toggle =
            viewport === 'desktop'
              ? setDesktopSidebarOpen
              : setMobileSidebarOpen;
          toggle((value) => !value);
        }}
      />
      <Flex
        flex="1"
        minH={0}
        position="relative"
        css={{ '--explorer-mobile-sidebar-width': 'min(82%, 260px)' }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) closeSidebar();
        }}
      >
        <ExplorerSidebar
          pinned={pinned}
          desktopOpen={desktopSidebarOpen}
          mobileOpen={mobileSidebarOpen}
          onNavigate={closeSidebar}
          onSelectFile={selectTreeFile}
          activeFileId={selected?.type === 'file' ? selected._id : undefined}
        />
        {mobileSidebarOpen && (
          <chakra.button
            type="button"
            aria-label="Close sidebar"
            position="absolute"
            inset="0 0 0 var(--explorer-mobile-sidebar-width)"
            zIndex={1}
            bg="blackAlpha.400"
            display={{ base: 'block', lg: 'none' }}
            onClick={closeSidebar}
          />
        )}
        <Flex
          flex="1"
          minW={0}
          direction="column"
          minH={0}
          data-testid="explorer-content"
          bg={surface.content}
        >
          {isPending ? (
            <Loader data-testid="explorer-loading" />
          ) : isError ? (
            <SomethingWentWrong data-testid="explorer-error" />
          ) : (
            <Grid
              flex="1"
              minH={0}
              templateColumns="minmax(0, 1fr)"
              templateRows={
                showQuickAccess
                  ? 'minmax(0, 35fr) minmax(0, 65fr)'
                  : 'minmax(0, 1fr)'
              }
            >
              {showQuickAccess && (
                <Box
                  as="section"
                  aria-labelledby="explorer-quick-access-title"
                  className={explorerScrollbarClassName}
                  minH={0}
                  overflowY="auto"
                  overscrollBehaviorY="contain"
                  borderBottomWidth="1px"
                  borderColor={border.light}
                  px={{ base: 3, lg: 5 }}
                  py={4}
                >
                  <Text
                    as="h2"
                    id="explorer-quick-access-title"
                    fontWeight="semibold"
                    mb={2}
                  >
                    Quick access
                  </Text>
                  <Grid
                    templateColumns={{
                      base: 'repeat(2, minmax(0, 1fr))',
                      xl: 'repeat(3, minmax(0, 1fr))',
                    }}
                    gap={1}
                  >
                    {quickAccess.map((resource) => (
                      <chakra.button
                        display="flex"
                        type="button"
                        textAlign="start"
                        key={resource._id}
                        minW={0}
                        h="58px"
                        alignItems="center"
                        gap={{ base: 2, lg: 3 }}
                        p={2}
                        rounded="md"
                        _hover={{ bg: state.hoverSurface }}
                        cursor="pointer"
                        onClick={() => {
                          const path = resource.path
                            ?.split('/')
                            .map(encodeURIComponent)
                            .join('/');
                          openFolder(resource, path);
                        }}
                      >
                        <FolderSVG dimensions="34px" empty={resource.empty} />
                        <Box minW={0}>
                          <Text truncate fontWeight="medium">
                            {resource.name}
                          </Text>
                          <Text color={icon.muted} truncate fontSize="xs">
                            {pinnedIds.has(resource._id)
                              ? 'Pinned folder'
                              : 'Folder'}
                          </Text>
                        </Box>
                      </chakra.button>
                    ))}
                  </Grid>
                </Box>
              )}
              <Flex direction="column" minH={0}>
                {showCategories && (
                  <Flex
                    gap={{ base: 1, md: 2 }}
                    px={{ base: 3, lg: 5 }}
                    pt={showQuickAccess ? 3 : 4}
                    pb={3}
                    flexShrink={0}
                    wrap="wrap"
                    aria-label="File categories"
                  >
                    {categories.map(({ value, label, icon: Icon }) => (
                      <Button
                        key={value}
                        size="xs"
                        variant="ghost"
                        rounded="full"
                        aria-pressed={category === value}
                        disabled={value === 'shared'}
                        bg={category === value ? surface.subtle : undefined}
                        color={category === value ? state.active : undefined}
                        onClick={() => {
                          if (value === category) return;
                          setCategory(value);
                          setSelection(undefined);
                        }}
                      >
                        <Icon /> {label}
                      </Button>
                    ))}
                  </Flex>
                )}
                <Box
                  as="section"
                  aria-label="File list"
                  className={explorerScrollbarClassName}
                  key={`${folderPath}/${category}/${view}`}
                  flex="1"
                  minH={0}
                  overflowY="auto"
                  overscrollBehaviorY="contain"
                  px={{ base: 3, lg: 5 }}
                  pt={showCategories ? 0 : 4}
                  pb={4}
                >
                  {isTrashView && (
                    <Alert.Root
                      data-testid="recycle-bin-notice"
                      status="info"
                      variant="subtle"
                      size="sm"
                      w="full"
                      mb={4}
                      alignItems="center"
                    >
                      <Alert.Indicator />
                      <Alert.Description>
                        Items in trash will be automatically deleted after 30
                        days
                      </Alert.Description>
                    </Alert.Root>
                  )}
                  {query && !count ? (
                    <NoMatchingResults
                      width="100%"
                      height="100%"
                      title="No matching files or folders"
                      description="Try a different name."
                    />
                  ) : (
                    <>
                      {view === 'content' && (
                        <ExplorerListHeader isTrashView={isTrashView} />
                      )}
                      <Grid
                        templateColumns={
                          view === 'large-icons'
                            ? 'repeat(auto-fill, minmax(112px, 1fr))'
                            : view === 'small-icons'
                              ? 'repeat(auto-fill, minmax(148px, 1fr))'
                              : 'minmax(0, 1fr)'
                        }
                        gap={
                          view === 'large-icons' || view === 'small-icons'
                            ? 1
                            : 0
                        }
                      >
                        {listedResources.map((resource) => (
                          <ExplorerResourceRow
                            key={resource._id}
                            resource={resource}
                            folderPath={folderPath}
                            view={view}
                            selected={selected?._id === resource._id}
                            locationLabel={resourceLocation(
                              isTrashView || resource.path
                                ? resource.path
                                    ?.split('/')
                                    .slice(0, -1)
                                    .join('/') || folderPath
                                : decodeURIComponent(folderPath)
                            )}
                            onSelect={() =>
                              setSelection({
                                folder: folderPath,
                                id: resource._id,
                              })
                            }
                            onOpen={() => openFolder(resource)}
                            {...commonHandlers}
                          />
                        ))}
                      </Grid>
                      {!count && (
                        <Text py={8} color={icon.muted} textAlign="center">
                          {isTrashView
                            ? 'Recycle Bin is empty'
                            : category === 'favorites' && showCategories
                              ? 'No favorites yet'
                              : 'This folder is empty'}
                        </Text>
                      )}
                    </>
                  )}
                </Box>
              </Flex>
            </Grid>
          )}
        </Flex>
        <ExplorerDetails
          open={detailsOpen}
          title={activeCategory?.label ?? title}
          summaryIcon={activeCategory?.icon}
          resource={selected}
          count={isPending || isError ? undefined : count}
          inBin={isTrashView}
        />
      </Flex>
      <Flex
        minH="28px"
        px={3}
        align="center"
        gap={3}
        bg={surface.base}
        borderTopWidth="1px"
        borderColor={border.light}
        color={icon.muted}
        fontSize="xs"
        aria-live="polite"
      >
        {!isPending && !isError && (
          <Text>
            {count} {count === 1 ? 'item' : 'items'}
          </Text>
        )}
        {selected && <Text>1 selected</Text>}
      </Flex>
      <RenameResourceModal
        isOpen={!!selectedResource && !transferMode}
        onClose={() => setSelectedResource(null)}
        id={selectedResource?._id}
        type={selectedResource?.type}
        name={selectedResource?.name}
        fileFormat={selectedResource?.fileFormat}
      />

      <TransferResourceModal
        isOpen={!!transferMode}
        onClose={() => {
          setSelectedResource(null);
          setTransferMode(null);
        }}
        id={selectedResource?._id}
        path={folderPath}
        isCopy={transferMode === 'copy'}
      />
    </Flex>
  );
};
