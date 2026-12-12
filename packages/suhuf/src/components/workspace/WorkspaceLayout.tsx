import { Flex } from '@chakra-ui/react';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { BottomPanelWithHeader } from './BottomPanelWithHeader';
import { PersonalFileTabs } from './PersonalFileTabs';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WorkspaceSplitView } from './WorkspaceSplitView';

export function WorkspaceLayout() {
  const { layout, updateLayout } = useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [workspace, width] = useParentWidth();
  const [draft, setDraft] = useState<number>();
  const bottomId = useId();
  const open = Boolean(layout.isBottomTabOpen);
  const size = draft ?? layout.bottomPanelSize ?? 25;

  return (
    <Flex
      ref={workspace}
      flex="1"
      minH={0}
      w="100%"
      bg={surface.base}
      overflow="hidden"
      isolation="isolate"
    >
      <WorkspaceSidebar workspaceWidth={width} />
      <Flex flex="1" minW={0} minH={0} direction="column">
        <Flex flex="1" minH={0} minW={0} overflow="hidden" bg={surface.content}>
          <PersonalFileTabs>
            <WorkspaceSplitView />
          </PersonalFileTabs>
        </Flex>
        {open && (
          <WorkspaceResizeHandle
            label="Resize bottom panel"
            controls={bottomId}
            vertical={false}
            reverse
            value={size}
            min={15}
            max={65}
            onPreview={setDraft}
            onCommit={(bottomPanelSize) => updateLayout({ bottomPanelSize })}
          />
        )}
        <Flex
          id={bottomId}
          flex={open ? `0 0 calc(${size}% - ${size / 100}px)` : '0 0 auto'}
          minH={0}
          direction="column"
        >
          <BottomPanelWithHeader open={open} />
        </Flex>
      </Flex>
    </Flex>
  );
}
