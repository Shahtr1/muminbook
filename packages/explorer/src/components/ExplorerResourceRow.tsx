import { Box, chakra, Grid, Text } from '@chakra-ui/react';
import { FileSVG } from '@muminbook/web/ui/icons/FileSVG';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ExplorerView, Resource, ResourceActions } from '../files/types';
import { ResourcesActionItems } from './ResourcesActionItems';
import { ItemToolbar } from './toolbar/ItemToolbar';

const explorerListColumns = {
  base: 'minmax(0, 1fr) 36px',
  md: 'minmax(0, 1fr) minmax(110px, 26%) 75px 36px',
};

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
});

function formatDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

export function ExplorerResourceRow({
  resource,
  folderPath,
  locationLabel,
  view,
  selected,
  onSelect,
  onOpen,
  ...actions
}: Required<ResourceActions> & {
  resource: Resource;
  folderPath: string;
  locationLabel: string;
  view: ExplorerView;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}) {
  const { surface, border, icon, state } = useSemanticColors();
  const isFolder = resource.type === 'folder';
  const isContent = view === 'content';
  const largeIcons = view === 'large-icons';
  const iconSize = largeIcons ? '48px' : isContent ? '29px' : '22px';
  const displayDate = formatDate(
    resource.deleted ? resource.deletedAt : resource.accessedAt
  );
  const activate = () => {
    if (!isFolder) onSelect();
    onOpen();
  };

  return (
    <Grid
      data-testid={isFolder ? 'folder-item' : 'file-item'}
      data-resource-id={resource._id}
      data-resource-name={resource.name}
      templateColumns={isContent ? explorerListColumns : 'minmax(0, 1fr) 36px'}
      alignItems="center"
      minH={largeIcons ? '104px' : isContent ? '54px' : '39px'}
      borderBottomWidth={isContent || view === 'list' ? '1px' : undefined}
      rounded={largeIcons || view === 'small-icons' ? 'sm' : undefined}
      position="relative"
      borderColor={border.light}
      bg={selected ? surface.subtle : undefined}
      _hover={{ bg: state.hoverSurface }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onSelect();
      }}
    >
      <chakra.button
        display="flex"
        type="button"
        onClick={activate}
        aria-pressed={isFolder ? undefined : selected}
        textAlign={largeIcons ? 'center' : 'start'}
        flexDirection={largeIcons ? 'column' : 'row'}
        justifyContent={largeIcons ? 'center' : undefined}
        gridColumn={largeIcons ? '1 / -1' : undefined}
        minW={0}
        alignItems="center"
        gap={largeIcons ? 1 : 3}
        p={2}
        cursor="pointer"
        w="full"
        h="full"
      >
        {isFolder ? (
          <FolderSVG dimensions={iconSize} empty={resource.empty} />
        ) : (
          <FileSVG
            dimensions={isContent ? '27px' : iconSize}
            activeColor="brand.500"
          />
        )}
        <Box minW={0}>
          <Text truncate fontWeight="medium">
            {resource.name}
          </Text>
          {isContent && (
            <Text fontSize="xs" truncate color={icon.muted}>
              {locationLabel}
            </Text>
          )}
        </Box>
      </chakra.button>
      {isContent && (
        <>
          <Text
            display={{ base: 'none', md: 'block' }}
            px={2}
            color={icon.muted}
            truncate
          >
            {displayDate ?? '—'}
          </Text>
          <Text
            display={{ base: 'none', md: 'block' }}
            px={2}
            color={icon.muted}
          >
            {isFolder ? 'Folder' : 'File'}
          </Text>
        </>
      )}
      {resource.name !== 'lost+found' && (
        <Box
          position={largeIcons ? 'absolute' : undefined}
          top={largeIcons ? 1 : undefined}
          insetEnd={largeIcons ? 1 : undefined}
        >
          <ItemToolbar inline label={`Actions for ${resource.name}`}>
            <ResourcesActionItems
              resource={resource}
              pathFromUrl={folderPath}
              {...actions}
            />
          </ItemToolbar>
        </Box>
      )}
    </Grid>
  );
}

export function ExplorerListHeader({ isTrashView }: { isTrashView: boolean }) {
  const { icon, border } = useSemanticColors();

  return (
    <Grid
      templateColumns={explorerListColumns}
      minH="34px"
      alignItems="center"
      color={icon.muted}
      fontSize="xs"
      borderBottomWidth="1px"
      borderColor={border.light}
    >
      <Text px={2}>Name</Text>
      <Text display={{ base: 'none', md: 'block' }} px={2}>
        {isTrashView ? 'Date deleted' : 'Date accessed'}
      </Text>
      <Text display={{ base: 'none', md: 'block' }} px={2}>
        Type
      </Text>
    </Grid>
  );
}
