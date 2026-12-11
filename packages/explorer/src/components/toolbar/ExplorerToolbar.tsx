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
  LuClipboard,
  LuCopy,
  LuEllipsis,
  LuFilter,
  LuList,
  LuRefreshCw,
  LuPencil,
  LuScissors,
  LuShare,
  LuTrash2,
} from 'react-icons/lu';
import { useCreateResource } from '../../hooks/useCreateResource';
import { XBreadCrumb } from '../XBreadCrumb';
import { AddMenu } from './AddMenu';
import { ExplorerSearch } from './ExplorerSearch';

export type ExplorerSort = 'default' | 'name' | 'type';
const editCommands = [
  { label: 'Cut', icon: LuScissors },
  { label: 'Copy', icon: LuCopy },
  { label: 'Paste', icon: LuClipboard },
  { label: 'Rename', icon: LuPencil },
  { label: 'Share', icon: LuShare },
  { label: 'Delete', icon: LuTrash2 },
];

export function ExplorerToolbar({
  folderPath,
  title,
  isTrashView,
  desktopSidebarOpen,
  mobileSidebarOpen,
  detailsOpen,
  sort,
  compact,
  onToggleSidebar,
  onToggleDetails,
  onSort,
  onToggleCompact,
  onRefresh,
}: {
  folderPath: string;
  title: string;
  isTrashView: boolean;
  desktopSidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  detailsOpen: boolean;
  sort: ExplorerSort;
  compact: boolean;
  onToggleSidebar: (viewport: 'desktop' | 'mobile') => void;
  onToggleDetails: () => void;
  onSort: (sort: ExplorerSort) => void;
  onToggleCompact: () => void;
  onRefresh: () => void;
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
        gap={1}
        px={{ base: 2, lg: 4 }}
        minH="49px"
        borderBottomWidth="1px"
        borderColor={border.light}
      >
        <IconButton
          display={{ base: 'inline-flex', lg: 'none' }}
          size="sm"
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
        <Flex
          align="center"
          gap={0.5}
          borderInlineStartWidth="1px"
          borderColor={border.light}
          ps={1}
          ms={1}
          display={{ base: 'none', lg: 'flex' }}
        >
          {editCommands.map(({ label, icon: Icon }) => (
            <IconButton
              key={label}
              size="sm"
              variant="ghost"
              disabled
              aria-label={label}
              title={label}
            >
              <Icon />
            </IconButton>
          ))}
        </Flex>
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button size="sm" variant="ghost">
              <LuArrowDownUp /> Sort
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content style={{ backgroundColor: menuBackground }}>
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
            <Button size="sm" variant="ghost">
              <LuList /> View
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content style={{ backgroundColor: menuBackground }}>
                <Menu.CheckboxItem
                  value="compact"
                  checked={compact}
                  onCheckedChange={onToggleCompact}
                >
                  <Menu.ItemIndicator />
                  Compact rows
                </Menu.CheckboxItem>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
        <Button
          size="sm"
          variant="ghost"
          disabled
          display={{ base: 'none', lg: 'inline-flex' }}
        >
          <LuFilter /> Filter
        </Button>
        <Menu.Root>
          <Menu.Trigger asChild>
            <IconButton
              size="sm"
              variant="ghost"
              aria-label="More commands"
              title="More commands"
            >
              <LuEllipsis />
            </IconButton>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content style={{ backgroundColor: menuBackground }}>
                <Menu.Item value="refresh" onSelect={onRefresh}>
                  <LuRefreshCw /> Refresh
                </Menu.Item>
                {editCommands.map(({ label, icon: Icon }) => (
                  <Menu.Item key={label} value={label} disabled>
                    <Icon /> {label}
                  </Menu.Item>
                ))}
                <Menu.Item value="filter" disabled>
                  <LuFilter /> Filter
                </Menu.Item>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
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
