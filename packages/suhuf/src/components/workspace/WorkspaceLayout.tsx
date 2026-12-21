import { Flex } from '@chakra-ui/react';
import type { QuranDivisionColors } from '@muminbook/core';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { BottomPanelWithHeader } from './BottomPanelWithHeader';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WorkspaceSplitView } from './WorkspaceSplitView';
import { useWorkspacePaneSize } from '../../hooks/useWorkspacePaneSize';
import {
  workspaceFrame,
  workspaceGutter,
  workspacePaneBasis,
  workspacePaneMinHeight,
  workspacePaneMinWidth,
  workspaceResizeRange,
} from './workspaceAppearance';

export function WorkspaceLayout({
  divisionColors,
  renderTabBarActions,
}: {
  divisionColors: QuranDivisionColors;
  renderTabBarActions?: (controls: ReactNode) => ReactNode;
}) {
  const { layout, updateLayout, focusMode, sourceLink } =
    useSuhufWorkspaceContext();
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
    (paneSize.width > 0 && paneSize.width < paneMinimum * 2 + workspaceGutter);
  const upperMinimum =
    stacked && (layout.isSplit || sourceLink)
      ? workspacePaneMinHeight * 2 + workspaceGutter
      : workspacePaneMinHeight;
  const minimumHeight =
    focusMode === 'bottom'
      ? workspacePaneMinHeight
      : focusMode === 'reader'
        ? upperMinimum
        : upperMinimum + workspacePaneMinHeight + workspaceGutter;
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
      pt={`${workspaceGutter}px`}
      pe={`${workspaceGutter}px`}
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
            mt={open || focusMode ? undefined : `${workspaceGutter}px`}
            {...workspaceFrame}
            borderColor={surface.gutter}
          >
            <BottomPanelWithHeader
              open={open}
              renderTabBarActions={renderTabBarActions}
            />
          </Flex>
        </Flex>
      </Flex>
    </Flex>
  );
}
