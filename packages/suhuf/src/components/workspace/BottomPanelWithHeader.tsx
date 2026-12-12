import { Box, chakra, Flex, Icon, Tabs } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId } from 'react';
import { LuChevronUp, LuMaximize, LuMinimize, LuX } from 'react-icons/lu';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { WorkspaceAction } from './WorkspaceAction';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';

const bottomTabs = [
  { value: 'debug', label: 'Debug' },
  { value: 'terminal', label: 'Terminal' },
  { value: 'code', label: 'Code' },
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
        <Flex align="center" alignSelf="center" h="32px" flexShrink={0} pe={1}>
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
        <Tabs.Content value="debug" p={2} overflowY="auto">
          No debug output.
        </Tabs.Content>
        <Tabs.Content
          value="terminal"
          className={suhufScrollbarClassName}
          minH={0}
          p={0}
          overflowY="auto"
        >
          {Array.from({ length: 20 }, (_, index) => (
            <Flex key={index}>Line {index + 1}</Flex>
          ))}
        </Tabs.Content>
        <Tabs.Content value="code" p={2} overflowY="auto">
          No code to display.
        </Tabs.Content>
      </Flex>
    </Tabs.Root>
  );
};
