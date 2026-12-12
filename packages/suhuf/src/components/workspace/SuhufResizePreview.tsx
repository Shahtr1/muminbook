import { Flex, Stack, Tabs, Text } from '@chakra-ui/react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState } from 'react';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import {
  workspaceFrame,
  workspacePaneBasis,
  workspaceTabList,
} from './workspaceAppearance';
import { WorkspaceDocumentTab } from './WorkspaceDocumentTab';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';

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
        <Flex css={tabBar} minW={0}>
          <Tabs.List
            className={suhufScrollbarClassName}
            css={workspaceTabList}
            w="full"
          >
            <WorkspaceDocumentTab value="Book notes" title="Book notes" />
            <WorkspaceDocumentTab value="References" title="References" />
            <WorkspaceDocumentTab
              value="study-notes"
              title="Study notes and references for the monthly reading group"
            />
          </Tabs.List>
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
      <Stack gap={3} css={suhufScrollbarStyles}>
        <SuhufResizeExample vertical />
        <SuhufResizeExample vertical={false} />
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}
