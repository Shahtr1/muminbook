import { Box, Flex, Tabs, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  LuChevronDown,
  LuChevronUp,
  LuMaximize,
  LuMinimize,
  LuX,
} from 'react-icons/lu';
import { BottomPanelToggle } from './BottomPanelToggle';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import {
  activeConnectionSource,
  connectionId,
  defaultConnectionTabs,
} from '../../connections/connections';
import { ConnectionReader, ConnectionsPrompt } from './ConnectionReader';
import { ConnectionSourcesPopover } from './ConnectionSourcesPopover';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { WorkspaceAction } from './WorkspaceAction';
import { workspaceHeaderActions } from './workspaceAppearance';
import {
  ConnectionBookIcon,
  ConnectionFileIcon,
} from '../icons/ConnectionIcons';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';

export const BottomPanelWithHeader = ({
  open,
  renderTabBarActions,
}: {
  open: boolean;
  renderTabBarActions?: (controls: ReactNode) => ReactNode;
}) => {
  const {
    layout,
    panels,
    updateLayout,
    maximizedArea,
    setMaximizedArea,
    connectionMatches,
    clearConnectionMatches,
    openConnections,
    selectConnectionSource,
  } = useSuhufWorkspaceContext();
  const { surface, border } = useSemanticColors();
  const tabBar = useWorkspaceTabBar();
  const contentId = useId();
  const { books, isPending, isError, refetch } = useBooks();
  const initialized = useRef(false);
  const [localToolsSlot, setLocalToolsSlot] = useState<HTMLDivElement | null>(
    null
  );
  const sources = layout.connectionTabs ?? [];
  useEffect(() => {
    if (
      layout.connectionTabs !== undefined ||
      initialized.current ||
      isPending ||
      isError
    )
      return;
    initialized.current = true;
    const tabs = defaultConnectionTabs(books, panels);
    updateLayout({
      connectionTabs: tabs,
      bottomTab: tabs[0] ? connectionId(tabs[0]) : '',
    });
  }, [books, panels, isPending, isError, layout.connectionTabs, updateLayout]);
  const bottomTabs = sources.map((tab) => ({
    value: connectionId(tab),
    icon: tab.kind === 'book' ? <ConnectionBookIcon /> : <ConnectionFileIcon />,
    label:
      tab.kind === 'book'
        ? (books.find((book) => book.uuid === tab.source)?.label ?? tab.name)
        : tab.name,
  }));
  const activeSource = activeConnectionSource(layout);
  const selected = activeSource ? connectionId(activeSource) : '';
  const matches =
    connectionMatches?.sourceId === selected ? connectionMatches : undefined;
  const maximized = maximizedArea === 'bottom-panel';
  const expanded = open || maximized;
  const select = selectConnectionSource;

  return (
    <Tabs.Root
      value={selected}
      onValueChange={({ value }) => select(value)}
      variant="plain"
      size="sm"
      _horizontal={{ display: 'flex' }}
      flexDirection="column"
      flex={1}
      minH={0}
      w="100%"
      bg={surface.content}
    >
      <Flex
        data-testid="suhuf-bottom-panel-header"
        flexShrink={0}
        minW={0}
        css={tabBar}
        onClick={({ currentTarget, target }) => {
          if (
            !expanded &&
            (target === currentTarget ||
              (target instanceof Element &&
                target.parentElement === currentTarget &&
                target.getAttribute('role') === 'tablist'))
          ) {
            updateLayout({ isBottomTabOpen: true });
          }
        }}
      >
        <WorkspaceTabStrip
          tabs={bottomTabs}
          selected={selected}
          label="Bottom panel tabs"
          overflowLabel="More bottom panel tabs"
          onSelect={select}
          onTabClick={(value) => {
            if (value === selected && !open)
              updateLayout({ isBottomTabOpen: true });
          }}
        />
        <Flex
          css={[
            workspaceHeaderActions,
            {
              alignSelf: 'stretch',
              h: 'auto',
              '& > button': { alignSelf: 'stretch', h: 'auto' },
            },
          ]}
        >
          {matches && activeSource && (
            <Flex align="center" gap="1" px="1" aria-label="Connection matches">
              <WorkspaceAction
                label="Previous connection match"
                icon={LuChevronUp}
                disabled={matches.activeIndex === 0}
                onClick={() =>
                  openConnections(
                    [activeSource],
                    matches.positions[matches.activeIndex - 1],
                    [],
                    matches.positions
                  )
                }
              />
              <Text fontSize="xs" whiteSpace="nowrap">
                {matches.activeIndex + 1} of {matches.positions.length}
              </Text>
              <WorkspaceAction
                label="Next connection match"
                icon={LuChevronDown}
                disabled={matches.activeIndex === matches.positions.length - 1}
                onClick={() =>
                  openConnections(
                    [activeSource],
                    matches.positions[matches.activeIndex + 1],
                    [],
                    matches.positions
                  )
                }
              />
              <WorkspaceAction
                label="Close connection matches"
                icon={LuX}
                onClick={clearConnectionMatches}
              />
            </Flex>
          )}
          <ConnectionSourcesPopover
            tabs={sources}
            books={books}
            onApply={(connectionTabs) =>
              updateLayout({
                connectionTabs,
                bottomTab: connectionTabs.some(
                  (tab) => connectionId(tab) === selected
                )
                  ? selected
                  : connectionTabs[0]
                    ? connectionId(connectionTabs[0])
                    : '',
              })
            }
          />
          {activeSource && (
            <WorkspaceAction
              label="Close source tab"
              icon={LuX}
              onClick={() => {
                const connectionTabs = sources.filter(
                  (tab) => connectionId(tab) !== selected
                );
                updateLayout({
                  connectionTabs,
                  bottomTab: connectionTabs[0]
                    ? connectionId(connectionTabs[0])
                    : '',
                });
              }}
            />
          )}
          <WorkspaceAction
            label={maximized ? 'Restore bottom panel' : 'Maximize bottom panel'}
            icon={maximized ? LuMinimize : LuMaximize}
            onClick={() => setMaximizedArea(maximized ? null : 'bottom-panel')}
          />
          <Box
            aria-hidden="true"
            borderInlineStartWidth="1px"
            borderColor={border.default}
            h="16px"
            mx={1}
          />
          <BottomPanelToggle
            expanded={expanded}
            controls={contentId}
            onToggle={() => {
              if (maximized) setMaximizedArea(null);
              updateLayout({ isBottomTabOpen: !expanded });
            }}
          />
          {!renderTabBarActions && (
            <Flex
              ref={setLocalToolsSlot}
              display={{ base: 'flex', md: 'none' }}
              flexShrink={0}
              align="center"
            />
          )}
        </Flex>
      </Flex>
      <Flex
        id={contentId}
        flex={1}
        minH={0}
        direction="column"
        display={expanded ? 'flex' : 'none'}
      >
        {isPending ? (
          <Loader />
        ) : isError ? (
          <SomethingWentWrong transparent onRetry={() => void refetch()} />
        ) : !sources.length ? (
          <ConnectionsPrompt>Add sources to Connections.</ConnectionsPrompt>
        ) : (
          sources.map((tab) => (
            <Tabs.Content
              key={connectionId(tab)}
              value={connectionId(tab)}
              aria-label={
                bottomTabs.find((item) => item.value === connectionId(tab))
                  ?.label
              }
              minH={0}
              flex="1"
              p="0"
              css={{ '--tabs-content-padding': '0px' }}
              overflow="hidden"
              display={connectionId(tab) === selected ? 'flex' : 'none'}
              flexDirection="column"
            >
              {expanded && connectionId(tab) === selected && (
                <ConnectionReader
                  tab={tab}
                  books={books}
                  renderMobileTools={
                    renderTabBarActions ??
                    ((controls) =>
                      localToolsSlot
                        ? createPortal(controls, localToolsSlot)
                        : null)
                  }
                />
              )}
            </Tabs.Content>
          ))
        )}
      </Flex>
    </Tabs.Root>
  );
};
