import { Box, chakra, Flex, Icon, Tabs } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId } from 'react';
import { LuChevronUp, LuMaximize, LuMinimize, LuX } from 'react-icons/lu';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { WorkspaceAction } from './WorkspaceAction';
import { workspaceHeaderActions } from './workspaceAppearance';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';

const bottomTabs = [
  { value: 'debug', label: 'Debug', content: 'No debug output.' },
  {
    value: 'terminal',
    label: 'Terminal',
    content: Array.from({ length: 20 }, (_, index) => (
      <Flex key={index}>Line {index + 1}</Flex>
    )),
  },
  { value: 'code', label: 'Code', content: 'No code to display.' },
];

export const BottomPanelWithHeader = ({ open }: { open: boolean }) => {
  const { layout, updateLayout, focusMode, setFocusMode } =
    useSuhufWorkspaceContext();
  const { surface, border } = useSemanticColors();
  const tabBar = useWorkspaceTabBar();
  const contentId = useId();
  const selected =
    bottomTabs.find((tab) => tab.value === layout.bottomTab)?.value ??
    'terminal';
  const maximized = focusMode === 'bottom';
  const expanded = open || maximized;
  const actionStyles = useWorkspaceActionStyles(expanded);
  const select = (value: string) =>
    updateLayout({ bottomTab: value, isBottomTabOpen: true });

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
        <Flex css={workspaceHeaderActions}>
          <WorkspaceAction
            label={maximized ? 'Restore bottom panel' : 'Maximize bottom panel'}
            icon={maximized ? LuMinimize : LuMaximize}
            onClick={() => setFocusMode(maximized ? null : 'bottom')}
          />
          <Box
            aria-hidden="true"
            borderInlineStartWidth="1px"
            borderColor={border.default}
            h="16px"
            mx={1}
          />
          <chakra.button
            type="button"
            aria-label={
              expanded ? 'Collapse bottom panel' : 'Expand bottom panel'
            }
            aria-expanded={expanded}
            aria-controls={contentId}
            css={actionStyles}
            onClick={() => {
              if (maximized) setFocusMode(null);
              updateLayout({ isBottomTabOpen: !expanded });
            }}
          >
            <Icon boxSize={5} as={expanded ? LuX : LuChevronUp} />
          </chakra.button>
        </Flex>
      </Flex>
      <Flex
        id={contentId}
        flex={1}
        minH={0}
        direction="column"
        display={expanded ? 'flex' : 'none'}
      >
        {bottomTabs.map(({ value, label, content }) => (
          <Tabs.Content
            key={value}
            value={value}
            aria-label={label}
            className={
              value === 'terminal' ? suhufScrollbarClassName : undefined
            }
            minH={0}
            p={value === 'terminal' ? 0 : 2}
            overflowY="auto"
          >
            {content}
          </Tabs.Content>
        ))}
      </Flex>
    </Tabs.Root>
  );
};
