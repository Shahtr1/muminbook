import { Flex } from '@chakra-ui/react';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { BottomPanelWithHeader } from './BottomPanelWithHeader';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WorkspaceSplitView } from './WorkspaceSplitView';
import {
  workspaceDividerSize,
  workspaceFrame,
  workspacePaneBasis,
} from './workspaceAppearance';

export function WorkspaceLayout() {
  const { layout, updateLayout, focusMode } = useSuhufWorkspaceContext();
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
      pt="4px"
      pe="4px"
      overflow="hidden"
      isolation="isolate"
    >
      {!focusMode && <WorkspaceSidebar workspaceWidth={width} />}
      <Flex flex="1" minW={0} minH={0} direction="column">
        <WorkspaceSplitView />
        {!focusMode && open && (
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
          display={focusMode === 'reader' ? 'none' : 'flex'}
          flex={
            focusMode === 'bottom'
              ? '1'
              : open
                ? workspacePaneBasis(size)
                : '0 0 auto'
          }
          minH={0}
          direction="column"
          mt={open || focusMode ? undefined : `${workspaceDividerSize}px`}
          {...workspaceFrame}
          borderColor={surface.gutter}
        >
          <BottomPanelWithHeader open={open} />
        </Flex>
      </Flex>
    </Flex>
  );
}
