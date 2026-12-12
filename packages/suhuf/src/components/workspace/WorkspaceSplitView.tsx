import { Flex } from '@chakra-ui/react';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { Loader } from '@muminbook/web/ui/Loader';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { lazy, Suspense, useId, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { SuhufPanel } from '../../types';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import { PanelHeader } from '../panels/PanelHeader';
import { WelcomePanel } from '../panels/WelcomePanel';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { ReadingSidebarPanel } from '../sidebar/ReadingSidebarPanel';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufActiveAccent } from '../../suhufIdentity';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

const defaultRightPanel: SuhufPanel = {
  fileType: 'none',
  direction: 'right',
  active: false,
};

function PanelContent({ panel }: { panel: SuhufPanel }) {
  const { surahs } = useSuhufWorkspaceContext();
  const { position, savePosition } = useWorkspacePosition(
    [
      panel.direction,
      panel.fileType,
      panel.source,
      panel.division?.divisionType ?? 'surah',
      panel.division?.divisionNumber ?? 1,
    ],
    panel.scrollPosition
  );

  if (panel.fileType === 'reading' && panel.source) {
    return (
      <>
        <PanelHeader id={panel.source} direction={panel.direction} />
        <ReadingViewPanel
          source={panel.source}
          division={panel.division}
          surahs={surahs}
          sidebar={<ReadingSidebarPanel panel={panel} />}
          scrollbarClassName={suhufScrollbarClassName}
          initialPosition={position}
          onPositionChange={savePosition}
        />
      </>
    );
  }
  if (panel.fileType === 'user') {
    return (
      <Suspense fallback={<Loader />}>
        <EditorViewPanel position={position} onPositionChange={savePosition} />
      </Suspense>
    );
  }
  return <WelcomePanel />;
}

export function WorkspaceSplitView() {
  const { layout, panels, updateLayout, updatePanels } =
    useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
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
  const secondPanel = layout.isSplit
    ? (panels[1] ?? defaultRightPanel)
    : undefined;

  const renderPanel = (panel: SuhufPanel, index: number) => (
    <Flex
      key={panel.direction}
      id={index === 0 ? primaryId : undefined}
      flex={
        index === 0 && secondPanel
          ? `0 0 calc(${size}% - ${size / 100}px)`
          : '1'
      }
      minW={0}
      minH={0}
      direction="column"
      overflow="hidden"
      bg={surface.content}
      borderTopWidth="2px"
      borderTopColor={panel.active ? suhufActiveAccent : 'transparent'}
      onFocus={() => selectPanel(index)}
      onPointerDown={() => selectPanel(index)}
    >
      <PanelContent
        key={JSON.stringify([panel.fileType, panel.source, panel.division])}
        panel={panel}
      />
    </Flex>
  );

  function selectPanel(index: number) {
    if (panels[index]?.active) return;
    const visiblePanels =
      panels[1] || !secondPanel ? panels : [...panels, secondPanel];
    updatePanels(
      visiblePanels.map((panel, i) => ({ ...panel, active: index === i }))
    );
  }

  return (
    <Flex
      w="100%"
      flex="1"
      minW={0}
      minH={0}
      direction={stacked ? 'column' : 'row'}
    >
      {panels[0] && renderPanel(panels[0], 0)}
      {secondPanel && (
        <WorkspaceResizeHandle
          key={ratioKey}
          label="Resize workspace split"
          controls={primaryId}
          vertical={!stacked}
          value={size}
          min={15}
          max={85}
          onPreview={setDraft}
          onCommit={(next) => updateLayout({ [ratioKey]: [next, 100 - next] })}
        />
      )}
      {secondPanel && renderPanel(secondPanel, 1)}
    </Flex>
  );
}
