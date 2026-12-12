import { chakra, Flex, Icon, Tabs } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useRef } from 'react';
import { IoIosArrowDown, IoIosArrowUp } from 'react-icons/io';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { useRevealWorkspaceTab } from './hooks/useRevealWorkspaceTab';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { workspaceTabList } from './workspaceAppearance';

const bottomTabs = [
  { value: 'debug', label: 'Debug' },
  { value: 'terminal', label: 'Terminal' },
  { value: 'code', label: 'Code' },
];

export const BottomPanelWithHeader = ({ open }: { open: boolean }) => {
  const { layout, updateLayout } = useSuhufWorkspaceContext();
  const { surface, icon } = useSemanticColors();
  const tabBar = useWorkspaceTabBar();
  const contentId = useId();
  const tabList = useRef<HTMLDivElement>(null);
  const selected =
    bottomTabs.find((tab) => tab.value === layout.bottomTab)?.value ??
    'terminal';
  useRevealWorkspaceTab(tabList, selected);

  return (
    <Tabs.Root
      value={selected}
      onValueChange={({ value }) =>
        updateLayout({ bottomTab: value, isBottomTabOpen: true })
      }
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
        gap={1}
        css={tabBar}
      >
        <Tabs.List
          aria-label="Bottom panel tabs"
          className={suhufScrollbarClassName}
          ref={tabList}
          flex="1"
          minW={0}
          css={workspaceTabList}
        >
          {bottomTabs.map(({ value, label }) => (
            <Tabs.Trigger
              key={value}
              data-workspace-tab=""
              value={value}
              onClick={() => {
                if (value === selected && !open)
                  updateLayout({ isBottomTabOpen: true });
              }}
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <chakra.button
          type="button"
          aria-label={open ? 'Collapse bottom panel' : 'Expand bottom panel'}
          aria-expanded={open}
          aria-controls={contentId}
          display="grid"
          placeItems="center"
          minW={8}
          alignSelf="flex-end"
          h="36px"
          color={icon.active}
          onClick={() => updateLayout({ isBottomTabOpen: !open })}
        >
          <Icon boxSize={5} as={open ? IoIosArrowDown : IoIosArrowUp} />
        </chakra.button>
      </Flex>
      <Flex
        id={contentId}
        flex={1}
        minH={0}
        direction="column"
        display={open ? 'flex' : 'none'}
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
