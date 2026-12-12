import { Flex, Stack, Tabs, Text } from '@chakra-ui/react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState } from 'react';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { workspaceFrame, workspacePaneBasis } from './workspaceAppearance';

function SuhufResizeExample({ vertical }: { vertical: boolean }) {
  const [saved, setSaved] = useState(50);
  const [draft, setDraft] = useState<number>();
  const { surface } = useSemanticColors();
  const tabBar = useWorkspaceTabBar();
  const size = draft ?? saved;
  const id = useId();
  return (
    <Flex
      h="112px"
      minW={0}
      direction={vertical ? 'row' : 'column'}
      bg={surface.base}
    >
      <Flex
        id={id}
        flex={workspacePaneBasis(size)}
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
        value={size}
        min={15}
        max={85}
        onPreview={setDraft}
        onCommit={setSaved}
      />
      <Tabs.Root
        defaultValue="Book notes"
        variant="plain"
        size="sm"
        flex={1}
        minW={0}
        bg={surface.content}
        {...workspaceFrame}
        borderColor={surface.gutter}
      >
        <Tabs.List css={tabBar} w="full" overflowX="auto">
          <Tabs.Trigger data-workspace-tab="" value="Book notes">
            Book notes
          </Tabs.Trigger>
          <Tabs.Trigger data-workspace-tab="" value="References">
            References
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content p={2} fontSize="xs" value="Book notes">
          Sample notes
        </Tabs.Content>
        <Tabs.Content p={2} fontSize="xs" value="References">
          Sample references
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
