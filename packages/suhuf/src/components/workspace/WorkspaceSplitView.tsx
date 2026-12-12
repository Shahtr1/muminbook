import { Flex } from '@chakra-ui/react';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { Loader } from '@muminbook/web/ui/Loader';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { lazy, Suspense, useId, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { SuhufPanel } from '../../types';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import { WelcomePanel } from '../panels/WelcomePanel';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { ReadingSidebarPanel } from '../sidebar/ReadingSidebarPanel';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufActiveAccent } from '../../suhufIdentity';
import { FilePreview } from './FilePreview';
import { PaneTabs } from './PaneTabs';
import { getActivePaneTab } from '../../workspaceTabs';
import { panelPositionIdentity } from '../../workspacePositionKey';
import {
  workspaceDividerSize,
  workspaceFrame,
  workspacePaneBasis,
} from './workspaceAppearance';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

function PanelContent({ panel, width }: { panel: SuhufPanel; width: number }) {
  const { surahs, focusMode, setFocusMode } = useSuhufWorkspaceContext();
  const { position, savePosition } = useWorkspacePosition(
    panelPositionIdentity(panel),
    panel.scrollPosition
  );

  if (panel.fileType === 'reading' && panel.source) {
    return (
      <ReadingViewPanel
        source={panel.source}
        division={panel.division}
        surahs={surahs}
        sidebar={
          focusMode === 'reader' ? undefined : (
            <ReadingSidebarPanel panel={panel} paneWidth={width} />
          )
        }
        scrollbarClassName={suhufScrollbarClassName}
        initialPosition={position}
        onPositionChange={savePosition}
        readingFocused={focusMode === 'reader'}
        onToggleReadingFocus={() =>
          setFocusMode(focusMode === 'reader' ? null : 'reader')
        }
      />
    );
  }
  if (panel.fileType === 'user') {
    const tab = getActivePaneTab(panel);
    if (tab?.source && tab.name)
      return (
        <FilePreview
          id={tab.source}
          name={tab.name}
          direction={panel.direction}
        />
      );
    return (
      <Suspense fallback={<Loader />}>
        <EditorViewPanel position={position} onPositionChange={savePosition} />
      </Suspense>
    );
  }
  return <WelcomePanel />;
}

function WorkspacePane({
  panel,
  id,
  basis,
}: {
  panel: SuhufPanel;
  id?: string;
  basis?: string;
}) {
  const { focusPanel } = useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [pane, width] = useParentWidth();
  const focus = (event: { target: EventTarget }) => {
    if (
      event.target instanceof Element &&
      event.target.closest('[data-pane-tab-control]')
    )
      return;
    focusPanel(panel.direction);
  };
  return (
    <Flex
      as="section"
      aria-label={panel.direction === 'left' ? 'Left pane' : 'Right pane'}
      data-active-pane={panel.active ? '' : undefined}
      ref={pane}
      id={id}
      flex={basis ?? '1'}
      minW={0}
      minH={0}
      direction="column"
      bg={surface.content}
      {...workspaceFrame}
      borderColor={surface.gutter}
      borderTopWidth="2px"
      borderTopColor={panel.active ? suhufActiveAccent : surface.gutter}
      onFocus={focus}
      onPointerDown={focus}
    >
      <PaneTabs panel={panel}>
        <PanelContent
          key={JSON.stringify([panel.activeTabId, panel.division])}
          panel={panel}
          width={width}
        />
      </PaneTabs>
    </Flex>
  );
}

export function WorkspaceSplitView() {
  const { layout, panels, updateLayout, focusMode } =
    useSuhufWorkspaceContext();
  const stacked = useSafeBreakpointValue({ base: true, sm: false }) ?? false;
  const [draft, setDraft] = useState<number>();
  const primaryId = useId();
  const ratioKey = stacked ? 'mobileSplitRatio' : 'splitRatio';
  const [first, second] = layout[ratioKey] ?? [];
  const saved =
    Number.isFinite(first) && Number.isFinite(second) && first + second > 0
      ? Math.round((100 * first) / (first + second))
      : stacked
        ? 50
        : 75;
  const size = draft ?? Math.max(15, Math.min(85, saved));
  const secondPanel = layout.isSplit ? panels[1] : undefined;

  return (
    <Flex
      w="100%"
      display={focusMode === 'bottom' ? 'none' : 'flex'}
      flex="1"
      minW={0}
      minH={0}
      direction={stacked ? 'column' : 'row'}
    >
      <WorkspacePane
        panel={panels[0]}
        id={primaryId}
        basis={secondPanel ? workspacePaneBasis(size) : undefined}
      />
      {secondPanel &&
        (focusMode === 'reader' ? (
          <Flex flex={`0 0 ${workspaceDividerSize}px`} />
        ) : (
          <WorkspaceResizeHandle
            key={ratioKey}
            label="Resize workspace split"
            controls={primaryId}
            vertical={!stacked}
            value={size}
            min={15}
            max={85}
            onPreview={setDraft}
            onCommit={(next) =>
              updateLayout({ [ratioKey]: [next, 100 - next] })
            }
          />
        ))}
      {secondPanel && <WorkspacePane panel={secondPanel} />}
    </Flex>
  );
}
