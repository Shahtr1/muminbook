import {
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  Menu,
  Portal,
} from '@chakra-ui/react';
import {
  appDashboardSortOrders,
  appDashboardViews,
  type AppsDashboardConfig,
} from '@muminbook/core';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LuArrowDownUp, LuGrid2X2, LuGrid3X3 } from 'react-icons/lu';
import { MobileSearchButton } from './navigation/MobileSearchButton';

const views = {
  large: { label: 'Large tiles', icon: LuGrid2X2 },
  compact: { label: 'Compact tiles', icon: LuGrid3X3 },
} as const;

const sortLabels = {
  default: 'Default order',
  'name-asc': 'Name A–Z',
  'name-desc': 'Name Z–A',
} as const;

// Leave room for a readable search field beside the view and sort controls.
const minFullToolbarWidth = 384;
const minCenterWidth = 140;

export function FeatureCatalogToolbar({
  catalog,
  query,
  onQueryChange,
  config,
  onConfigChange,
  centerContent,
}: {
  catalog: 'Apps' | 'Games';
  query: string;
  onQueryChange: (query: string) => void;
  config: AppsDashboardConfig;
  onConfigChange: (patch: Partial<AppsDashboardConfig>) => void;
  centerContent?: ReactNode;
}) {
  const { border, brand, icon, state, surface, text } = useSemanticColors();
  const catalogName = catalog.toLowerCase();
  const searchLabel = `Search ${catalogName}`;
  const sortLabel = `Sort ${catalogName}`;
  const sortTriggerId = useId();
  const [toolbarRef, width] = useParentWidth();
  const compact =
    width < minFullToolbarWidth + (centerContent ? minCenterWidth : 0);
  const [searchOpen, setSearchOpen] = useState(false);
  const expanded = compact && (searchOpen || Boolean(query));
  const searchButton = useRef<HTMLButtonElement>(null);
  const restoreSearchFocus = useRef(false);

  useLayoutEffect(() => {
    if (!expanded && restoreSearchFocus.current) {
      restoreSearchFocus.current = false;
      searchButton.current?.focus();
    }
  }, [expanded]);

  return (
    <Flex
      ref={toolbarRef}
      role="group"
      aria-label={`${catalog} controls`}
      position="sticky"
      top={0}
      zIndex="sticky"
      bg={surface.page}
      align="center"
      gap={3}
      justify="space-between"
      borderBottomWidth="1px"
      borderColor={border.subtle}
      pb={4}
    >
      {!compact || expanded ? (
        <Box
          flex={!expanded && centerContent ? '0 1 35%' : '1'}
          minW={0}
          maxW={expanded ? undefined : '350px'}
        >
          <XSearch
            placeholder={searchLabel}
            inputAriaLabel={searchLabel}
            value={query}
            onChange={onQueryChange}
            height="40px"
            size="md"
            focused={expanded}
            onClose={
              expanded
                ? () => {
                    restoreSearchFocus.current = true;
                    setSearchOpen(false);
                  }
                : undefined
            }
          />
        </Box>
      ) : (
        <Tooltip content={searchLabel}>
          <MobileSearchButton
            ref={searchButton}
            data-overlay-trigger=""
            aria-label={searchLabel}
            aria-expanded={false}
            display="grid"
            flexShrink={0}
            boxSize="40px"
            bg={surface.content}
            color={icon.active}
            borderWidth="1px"
            borderColor={border.subtle}
            borderRadius="lg"
            _hover={{ bg: state.hoverSurface }}
            onClick={() => setSearchOpen(true)}
          />
        </Tooltip>
      )}
      {!expanded && centerContent && (
        <Box flex="1" minW={0}>
          {centerContent}
        </Box>
      )}
      {!expanded && (
        <Flex align="center" gap={2} flexShrink={0}>
          <Flex
            role="group"
            aria-label={`${catalog.slice(0, -1)} view`}
            borderWidth="1px"
            borderColor={border.subtle}
            borderRadius="lg"
            p="1"
            gap="1"
            bg={surface.content}
          >
            {appDashboardViews.map((value) => {
              const { label, icon: ViewIcon } = views[value];
              const selected = config.view === value;
              return (
                <Tooltip content={label} key={value}>
                  <Button
                    size="sm"
                    variant={selected ? 'solid' : 'ghost'}
                    colorPalette="teal"
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={() => onConfigChange({ view: value })}
                  >
                    <Icon as={ViewIcon} boxSize={4} />
                  </Button>
                </Tooltip>
              );
            })}
          </Flex>
          <Menu.Root
            aria-label={sortLabel}
            ids={{ trigger: sortTriggerId }}
            lazyMount
            unmountOnExit
            positioning={{ placement: 'bottom-end' }}
          >
            <Tooltip
              ids={{ trigger: sortTriggerId }}
              content={`${sortLabel} · ${sortLabels[config.sort]}`}
              placement="top"
            >
              <Menu.Trigger asChild>
                <IconButton
                  data-overlay-trigger=""
                  aria-label={sortLabel}
                  size="sm"
                  boxSize="40px"
                  variant="outline"
                  bg={surface.content}
                  color={icon.active}
                  borderColor={border.subtle}
                  borderRadius="lg"
                  _hover={{ bg: state.hoverSurface }}
                  _expanded={{ borderColor: brand.primary }}
                >
                  <LuArrowDownUp aria-hidden="true" />
                </IconButton>
              </Menu.Trigger>
            </Tooltip>
            <Portal>
              <Menu.Positioner>
                <Menu.Content
                  bg={surface.content}
                  color={text.primary}
                  borderWidth="1px"
                  borderColor={border.subtle}
                  borderRadius="lg"
                  boxShadow="lg"
                  p="1"
                >
                  <Menu.RadioItemGroup
                    value={config.sort}
                    onValueChange={({ value }) => {
                      const sort = appDashboardSortOrders.find(
                        (order) => order === value
                      );
                      if (sort) onConfigChange({ sort });
                    }}
                  >
                    {appDashboardSortOrders.map((value) => (
                      <Menu.RadioItem
                        key={value}
                        value={value}
                        _highlighted={{ bg: state.hoverSurface }}
                      >
                        <Menu.ItemIndicator color={brand.primary} />
                        <Menu.ItemText>{sortLabels[value]}</Menu.ItemText>
                      </Menu.RadioItem>
                    ))}
                  </Menu.RadioItemGroup>
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>
        </Flex>
      )}
    </Flex>
  );
}
