import { Box, Flex, Tabs } from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { SuhufPanel } from '../../types';
import { getActivePaneTab } from '../../workspaceTabs';
import { PanelHeader } from '../panels/PanelHeader';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';
import { MoveToOtherPaneIcon } from '../icons/MoveToOtherPaneIcon';
import { WorkspaceAction } from './WorkspaceAction';
import { LuMaximize, LuX } from 'react-icons/lu';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function PaneTabs({
  panel,
  children,
  readingSettings,
}: {
  panel: SuhufPanel;
  children: ReactNode;
  readingSettings?: ReactNode;
}) {
  const { selectTab, closeTab, focusPanel, moveTab, focusMode, setFocusMode } =
    useSuhufWorkspaceContext();
  const { border } = useSemanticColors();
  const { books } = useBooks();
  const tabBar = useWorkspaceTabBar();
  const header = useRef<HTMLDivElement>(null);
  const focusAfterClose = useRef(false);
  const { direction } = panel;
  const selected = getActivePaneTab(panel);
  const selectedId = selected?.id;

  useLayoutEffect(() => {
    if (focusAfterClose.current) {
      focusAfterClose.current = false;
      header.current
        ?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')
        ?.focus({ preventScroll: true });
    }
  }, [selectedId]);

  if (!selected) return children;
  const tabs = (panel.tabs ?? []).map((tab) => ({
    value: tab.id,
    label:
      tab.name ??
      (tab.fileType === 'reading'
        ? (books.find(({ uuid }) => uuid === tab.source)?.label ??
          tab.source ??
          'Book')
        : 'Editor'),
  }));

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
        ref={header}
        data-pane-tab-control=""
        css={tabBar}
        flexShrink={0}
        minW={0}
      >
        <WorkspaceTabStrip
          tabs={tabs}
          selected={selected.id}
          label={direction === 'left' ? 'Left pane tabs' : 'Right pane tabs'}
          overflowLabel={`More ${direction} pane tabs`}
          onSelect={(id) => selectTab(direction, id)}
          onTabClick={(id) => {
            if (id === selectedId) focusPanel(direction, true);
          }}
        />
        <Flex align="center" alignSelf="center" flexShrink={0} h="32px" pe={1}>
          <Box
            css={{
              '& svg': {
                transform:
                  direction === 'right'
                    ? { base: 'rotate(-90deg)', sm: 'scaleX(-1)' }
                    : { base: 'rotate(90deg)', sm: 'none' },
              },
            }}
          >
            <WorkspaceAction
              label="Move to other pane"
              icon={MoveToOtherPaneIcon}
              onClick={() => moveTab(direction)}
            />
          </Box>
          {selected.fileType === 'reading' && (
            <PanelHeader
              description={
                books.find(({ uuid }) => uuid === selected.source)?.description
              }
            />
          )}
          {!focusMode && (
            <WorkspaceAction
              label="Maximize reading area"
              icon={LuMaximize}
              onClick={() => setFocusMode('reader')}
            />
          )}
          {readingSettings}
          <Box
            aria-hidden="true"
            borderInlineStartWidth="1px"
            borderColor={border.default}
            h="16px"
            mx={1}
          />
          <WorkspaceAction
            label={
              selected.fileType === 'reading' ? 'Close book' : 'Close file'
            }
            icon={LuX}
            onClick={closeSelected}
            close
          />
        </Flex>
      </Flex>
      <Tabs.Content
        value={selected.id}
        flex="1"
        minH={0}
        minW={0}
        p={0}
        _horizontal={{ pt: 0 }}
        overflow="hidden"
        display="flex"
        flexDirection="column"
      >
        {children}
      </Tabs.Content>
    </Tabs.Root>
  );
}
