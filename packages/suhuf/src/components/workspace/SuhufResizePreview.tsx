import { Flex, Stack, Tabs, Text } from '@chakra-ui/react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState } from 'react';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import {
  workspaceDividerSize,
  workspaceFrame,
  workspaceInlineGap,
  workspacePaneBasis,
} from './workspaceAppearance';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';

const previewTabs = [
  { value: 'Book notes', label: 'Book notes' },
  { value: 'References', label: 'References' },
  {
    value: 'study-notes',
    label: 'Study notes and references for the monthly reading group',
  },
];

function SuhufResizeExample({ vertical }: { vertical: boolean }) {
  const [saved, setSaved] = useState(50);
  const [selected, setSelected] = useState('Book notes');
  const { surface } = useSemanticColors();
  const tabBar = useWorkspaceTabBar();
  const id = useId();
  const gutter = vertical ? workspaceInlineGap : workspaceDividerSize;
  return (
    <Flex
      h="112px"
      minW={0}
      direction={vertical ? 'row' : 'column'}
      bg={surface.base}
    >
      <Flex
        id={id}
        flex={workspacePaneBasis(saved, gutter)}
        align="center"
        justify="center"
        bg={surface.content}
        {...workspaceFrame}
        borderColor={surface.gutter}
      >
        <Text fontSize="xs">{vertical ? 'Sidebar' : 'Book pane'}</Text>
      </Flex>
      <WorkspaceResizeHandle
        label={vertical ? 'Resize sample sidebar' : 'Resize sample book pane'}
        controls={id}
        vertical={vertical}
        gutter={gutter}
        value={saved}
        min={15}
        max={85}
        onCommit={setSaved}
      />
      <Tabs.Root
        value={selected}
        onValueChange={({ value }) => setSelected(value)}
        variant="plain"
        size="sm"
        flex={1}
        minW={0}
        bg={surface.content}
        {...workspaceFrame}
        borderColor={surface.gutter}
      >
        <Flex css={tabBar} minW={0}>
          <WorkspaceTabStrip
            label={vertical ? 'Sample sidebar tabs' : 'Sample book pane tabs'}
            tabs={previewTabs}
            selected={selected}
            overflowLabel={
              vertical
                ? 'More sample sidebar tabs'
                : 'More sample book pane tabs'
            }
            onSelect={setSelected}
          />
        </Flex>
        <Tabs.Content p={2} fontSize="xs" value="Book notes">
          Sample notes
        </Tabs.Content>
        <Tabs.Content p={2} fontSize="xs" value="References">
          Sample references
        </Tabs.Content>
        <Tabs.Content p={2} fontSize="xs" value="study-notes">
          Sample study notes
        </Tabs.Content>
      </Tabs.Root>
    </Flex>
  );
}

export function SuhufResizePreview() {
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Stack gap={3}>
        <SuhufResizeExample vertical />
        <SuhufResizeExample vertical={false} />
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}
