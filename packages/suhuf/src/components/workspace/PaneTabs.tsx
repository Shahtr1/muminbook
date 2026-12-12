import { Button, Flex, Tabs, Text } from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufActiveAccent } from '../../suhufIdentity';
import type { SuhufPanel } from '../../types';
import { getActivePaneTab } from '../../workspaceTabs';
import { PanelHeader } from '../panels/PanelHeader';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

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
  const { surface, text } = useSemanticColors();
  const tabList = useRef<HTMLDivElement>(null);
  const focusAfterClose = useRef(false);
  const { direction } = panel;
  const selected = getActivePaneTab(panel);
  const selectedId = selected?.id;
  const revealRequest = revealRequests[direction];

  useLayoutEffect(() => {
    const list = tabList.current;
    if (!list) return;
    const current = () =>
      list.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    function revealSelected() {
      const tab = current();
      if (!tab || !list) return;
      const viewport = list.getBoundingClientRect();
      const { left, right } = tab.getBoundingClientRect();
      if (left < viewport.left) list.scrollLeft += left - viewport.left;
      else if (right > viewport.right)
        list.scrollLeft += right - viewport.right;
    }
    revealSelected();
    if (focusAfterClose.current) {
      focusAfterClose.current = false;
      current()?.focus({ preventScroll: true });
    }
    const observer = new ResizeObserver(revealSelected);
    observer.observe(list);
    return () => observer.disconnect();
  }, [selectedId, revealRequest]);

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
      <Flex
        data-pane-tab-control=""
        bg={surface.base}
        borderBottomWidth="1px"
        borderColor={surface.gutter}
        flexShrink={0}
        minW={0}
      >
        <Tabs.List
          className={suhufScrollbarClassName}
          ref={tabList}
          aria-label={
            direction === 'left' ? 'Left pane tabs' : 'Right pane tabs'
          }
          overflowX="auto"
          overflowY="hidden"
          flex="1"
          minW={0}
          css={{
            '& [role=tab]': {
              borderRadius: 0,
              borderInlineEndWidth: '1px',
              borderInlineEndColor: surface.gutter,
              borderTopWidth: '2px',
              borderTopColor: 'transparent',
            },
            '& [aria-selected=true]': {
              bg: surface.content,
              color: text.primary,
              borderTopColor: suhufActiveAccent,
            },
          }}
        >
          {panel.tabs?.map((tab) => (
            <Tabs.Trigger
              key={tab.id}
              value={tab.id}
              flexShrink={0}
              maxW="100%"
              px={2}
              fontSize="xs"
              onClick={() => {
                if (tab.id === selectedId) focusPanel(direction);
              }}
            >
              <Text as="span" truncate>
                {tab.name ??
                  (tab.fileType === 'reading'
                    ? (books.find(({ uuid }) => uuid === tab.source)?.label ??
                      tab.source)
                    : 'Editor')}
              </Text>
            </Tabs.Trigger>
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
