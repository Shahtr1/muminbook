import { explorerScrollbarClassName } from '../scrollbar/ExplorerScrollbar';
import {
  Box,
  Button,
  Flex,
  IconButton,
  Menu,
  Portal,
  Text,
  useToken,
} from '@chakra-ui/react';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarRightSVG } from '@muminbook/web/ui/icons/sidebar/SidebarRightSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  LuArrowDownUp,
  LuFilter,
  LuGrid2X2,
  LuGrid3X3,
  LuList,
  LuListTree,
} from 'react-icons/lu';
import { useCreateResource } from '../../hooks/useCreateResource';
import type { ExplorerView } from '../../types';
import { XBreadCrumb } from '../XBreadCrumb';
import { AddMenu } from './AddMenu';
import { ExplorerSearch } from './ExplorerSearch';

export type ExplorerSort = 'default' | 'name' | 'type';

const viewOptions = [
  { value: 'large-icons', label: 'Large icons', icon: LuGrid2X2 },
  { value: 'small-icons', label: 'Small icons', icon: LuGrid3X3 },
  { value: 'list', label: 'List', icon: LuList },
  { value: 'content', label: 'Content', icon: LuListTree },
] as const;

export function ExplorerToolbar({
  folderPath,
  title,
  isTrashView,
  desktopSidebarOpen,
  mobileSidebarOpen,
  detailsOpen,
  sort,
  view,
  onToggleSidebar,
  onToggleDetails,
  onSort,
  onViewChange,
}: {
  folderPath: string;
  title: string;
  isTrashView: boolean;
  desktopSidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  detailsOpen: boolean;
  sort: ExplorerSort;
  view: ExplorerView;
  onToggleSidebar: (viewport: 'desktop' | 'mobile') => void;
  onToggleDetails: () => void;
  onSort: (sort: ExplorerSort) => void;
  onViewChange: (view: ExplorerView) => void;
}) {
  const { border, brand, surface } = useSemanticColors();
  const [detailsIconColor, menuBackground] = useToken('colors', [
    brand.primary,
    surface.base,
  ]);
  const { mutate: createResource } = useCreateResource();

  return (
    <Box bg={surface.base} flexShrink={0}>
      <Flex
        align="center"
        gap={2}
        px={{ base: 2, lg: 4 }}
        py={2}
        borderBottomWidth="1px"
        borderColor={border.light}
      >
        <XBreadCrumb />
        <ExplorerSearch
          height="34px"
          placeholder={`Search ${title}`}
          fileView
        />
      </Flex>
      <Flex
        aria-label="Explorer commands"
        bg={surface.base}
        align="center"
        gap={{ base: 0.5, lg: 1 }}
        px={{ base: 2, lg: 4 }}
        minH="49px"
        borderBottomWidth="1px"
        borderColor={border.light}
      >
        <IconButton
          display={{ base: 'inline-flex', lg: 'none' }}
          size="xs"
          variant="ghost"
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
          aria-controls="explorer-sidebar"
          aria-expanded={mobileSidebarOpen}
          onClick={() => onToggleSidebar('mobile')}
        >
          <SidebarLeftSVG
            active={mobileSidebarOpen}
            activeColor="currentColor"
          />
        </IconButton>
        <IconButton
          display={{ base: 'none', lg: 'inline-flex' }}
          size="sm"
          variant="ghost"
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
          aria-controls="explorer-sidebar"
          aria-expanded={desktopSidebarOpen}
          onClick={() => onToggleSidebar('desktop')}
        >
          <SidebarLeftSVG
            active={desktopSidebarOpen}
            activeColor="currentColor"
          />
        </IconButton>
        {!isTrashView && (
          <AddMenu
            data-testid="explorer-add"
            onCreate={({ name, type }) =>
              createResource({ name, type, path: folderPath })
            }
          />
        )}
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button size={{ base: 'xs', lg: 'sm' }} variant="ghost">
              <LuArrowDownUp /> Sort
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content
                style={{ backgroundColor: menuBackground }}
                className={explorerScrollbarClassName}
              >
                <Menu.RadioItemGroup
                  value={sort}
                  onValueChange={({ value }) => onSort(value as ExplorerSort)}
                >
                  <Menu.RadioItem value="default">
                    <Menu.ItemIndicator />
                    Default order
                  </Menu.RadioItem>
                  <Menu.RadioItem value="name">
                    <Menu.ItemIndicator />
                    Name
                  </Menu.RadioItem>
                  <Menu.RadioItem value="type">
                    <Menu.ItemIndicator />
                    Type
                  </Menu.RadioItem>
                </Menu.RadioItemGroup>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button size={{ base: 'xs', lg: 'sm' }} variant="ghost">
              <LuList /> View
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content
                style={{ backgroundColor: menuBackground }}
                className={explorerScrollbarClassName}
              >
                <Menu.RadioItemGroup
                  value={view}
                  onValueChange={({ value }) =>
                    onViewChange(value as ExplorerView)
                  }
                >
                  {viewOptions.map(({ value, label, icon: Icon }) => (
                    <Menu.RadioItem key={value} value={value}>
                      <Menu.ItemIndicator>
                        <Box boxSize="6px" bg="currentColor" rounded="full" />
                      </Menu.ItemIndicator>
                      <Icon />
                      {label}
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioItemGroup>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
        <Button size={{ base: 'xs', lg: 'sm' }} variant="ghost" disabled>
          <LuFilter /> Filter
        </Button>
        <Button
          display={{ base: 'none', lg: 'inline-flex' }}
          ms="auto"
          size="sm"
          variant="ghost"
          aria-controls="explorer-details"
          aria-expanded={detailsOpen}
          bg={detailsOpen ? surface.subtle : undefined}
          color={
            detailsOpen ? { base: brand.dark, _dark: brand.primary } : undefined
          }
          onClick={onToggleDetails}
        >
          <SidebarRightSVG
            active={detailsOpen}
            activeColor={detailsOpen ? detailsIconColor : 'currentColor'}
          />
          <Text as="span" color={detailsOpen ? 'inherit' : undefined}>
            Details
          </Text>
        </Button>
      </Flex>
    </Box>
  );
}
