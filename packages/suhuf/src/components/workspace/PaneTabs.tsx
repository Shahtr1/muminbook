import { Button, Flex, Tabs } from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { SuhufPanel } from '../../types';
import { getActivePaneTab } from '../../workspaceTabs';
import { PanelHeader } from '../panels/PanelHeader';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { useRevealWorkspaceTab } from './hooks/useRevealWorkspaceTab';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { WorkspaceDocumentTab } from './WorkspaceDocumentTab';
import { workspaceTabList } from './workspaceAppearance';

export function PaneTabs({
  panel,
  children,
}: {
  panel: SuhufPanel;
  children: ReactNode;
}) {
  const { selectTab, closeTab, focusPanel, revealRequests } =
    useSuhufWorkspaceContext();
  const { books } = useBooks();
  const tabBar = useWorkspaceTabBar();
  const tabList = useRef<HTMLDivElement>(null);
  const focusAfterClose = useRef(false);
  const { direction } = panel;
  const selected = getActivePaneTab(panel);
  const selectedId = selected?.id;
  useRevealWorkspaceTab(tabList, selectedId, revealRequests[direction]);

  useLayoutEffect(() => {
    if (focusAfterClose.current) {
      focusAfterClose.current = false;
      tabList.current
        ?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
        ?.focus({ preventScroll: true });
    }
  }, [selectedId]);

  if (!selected) return children;

  function closeSelected() {
    if (!selectedId) return;
    focusAfterClose.current = true;
    closeTab(direction, selectedId);
  }

  return (
    <Tabs.Root
      value={selected.id}
      onValueChange={({ value }) => selectTab(direction, value)}
      variant="plain"
      size="sm"
      _horizontal={{ display: 'flex' }}
      flexDirection="column"
      minW={0}
      minH={0}
      flex="1"
    >
      <Flex data-pane-tab-control="" css={tabBar} flexShrink={0} minW={0}>
        <Tabs.List
          className={suhufScrollbarClassName}
          ref={tabList}
          aria-label={
            direction === 'left' ? 'Left pane tabs' : 'Right pane tabs'
          }
          css={workspaceTabList}
          flex="1"
          minW={0}
        >
          {panel.tabs?.map((tab) => (
            <WorkspaceDocumentTab
              key={tab.id}
              value={tab.id}
              title={
                tab.name ??
                (tab.fileType === 'reading'
                  ? (books.find(({ uuid }) => uuid === tab.source)?.label ??
                    tab.source ??
                    'Book')
                  : 'Editor')
              }
              onClick={() => {
                if (tab.id === selectedId) focusPanel(direction);
              }}
            />
          ))}
        </Tabs.List>
        {selected.fileType === 'reading' ? (
          <PanelHeader
            description={
              books.find(({ uuid }) => uuid === selected.source)?.description
            }
            onClose={closeSelected}
          />
        ) : (
          <Button
            size="xs"
            variant="ghost"
            flexShrink={0}
            alignSelf="flex-end"
            h="36px"
            onClick={closeSelected}
          >
            Close file
          </Button>
        )}
      </Flex>
      <Tabs.Content
        value={selected.id}
        flex="1"
        minH={0}
        minW={0}
        p={0}
        overflow="hidden"
        display="flex"
        flexDirection="column"
      >
        {children}
      </Tabs.Content>
    </Tabs.Root>
  );
}
