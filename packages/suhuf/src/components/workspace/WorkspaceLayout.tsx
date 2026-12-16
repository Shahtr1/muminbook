import { Flex } from '@chakra-ui/react';
import type { QuranDivisionColors } from '@muminbook/core';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { BottomPanelWithHeader } from './BottomPanelWithHeader';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WorkspaceSplitView } from './WorkspaceSplitView';
import { useWorkspacePaneSize } from '../../hooks/useWorkspacePaneSize';
import {
  workspaceDividerSize,
  workspaceFrame,
  workspaceInlineGap,
  workspacePaneBasis,
  workspacePaneMinHeight,
  workspacePaneMinWidth,
  workspaceResizeRange,
} from './workspaceAppearance';

export function WorkspaceLayout({
  divisionColors,
}: {
  divisionColors: QuranDivisionColors;
}) {
  const { layout, updateLayout, focusMode } = useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [workspace, width] = useParentWidth();
  const [panes, paneSize] = useWorkspacePaneSize();
  const bottomId = useId();
  const open = Boolean(layout.isBottomTabOpen);
  const narrowScreen =
    useSafeBreakpointValue({ base: true, sm: false }) ?? false;
  const paneMinimum =
    useSafeBreakpointValue(workspacePaneMinWidth) ?? workspacePaneMinWidth.base;
  const stacked =
    narrowScreen ||
    (paneSize.width > 0 &&
      paneSize.width < paneMinimum * 2 + workspaceDividerSize);
  const upperMinimum =
    stacked && layout.isSplit
      ? workspacePaneMinHeight * 2 + workspaceDividerSize
      : workspacePaneMinHeight;
  const minimumHeight =
    focusMode === 'bottom'
      ? workspacePaneMinHeight
      : focusMode === 'reader'
        ? upperMinimum
        : upperMinimum + workspacePaneMinHeight + workspaceDividerSize;
  const { min, max } = workspaceResizeRange(
    paneSize.height,
    workspacePaneMinHeight,
    upperMinimum,
    65
  );
  const size = Math.max(min, Math.min(max, layout.bottomPanelSize ?? 25));

  return (
    <Flex
      ref={workspace}
      flex="1"
      minH={0}
      w="100%"
      bg={surface.base}
      pt="4px"
      pe={`${workspaceInlineGap}px`}
      overflowX="auto"
      overflowY="hidden"
      isolation="isolate"
    >
      {!focusMode && (
        <WorkspaceSidebar workspaceWidth={width} paneMinimum={paneMinimum} />
      )}
      <Flex flex="1" minW={`${paneMinimum}px`} minH={0} overflowY="auto">
        <Flex
          ref={panes}
          w="100%"
          h="100%"
          minH={`${minimumHeight}px`}
          direction="column"
        >
          <WorkspaceSplitView
            stacked={stacked}
            paneMinimum={paneMinimum}
            divisionColors={divisionColors}
          />
          {!focusMode && open && (
            <WorkspaceResizeHandle
              label="Resize bottom panel"
              controls={bottomId}
              vertical={false}
              reverse
              value={size}
              min={min}
              max={max}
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
    </Flex>
  );
}
