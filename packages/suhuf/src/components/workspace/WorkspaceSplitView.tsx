import { Flex } from '@chakra-ui/react';
import { type QuranDivisionColors } from '@muminbook/core';
import { useEffect, useId, useState } from 'react';
import { useWorkspacePaneSize } from '../../hooks/useWorkspacePaneSize';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { WorkspacePane } from './panes/WorkspacePane';
import {
  workspacePaneBasis,
  workspacePaneMinHeight,
  workspaceResizeRange,
} from './workspaceAppearance';

export function WorkspaceSplitView({
  stacked,
  paneMinimum,
  divisionColors,
}: {
  stacked: boolean;
  paneMinimum: number;
  divisionColors: QuranDivisionColors;
}) {
  const { layout, panels, updateLayout, maximizedArea, sourceLink } =
    useSuhufWorkspaceContext();

  const [split, { width, height }] = useWorkspacePaneSize(
    stacked ? 'height' : 'width'
  );

  const primaryId = useId();

  const ratioKey = stacked ? 'mobileSplitRatio' : 'splitRatio';

  const [selectionSizes, setSelectionSizes] = useState<{
    request: NonNullable<typeof sourceLink>;
    ratios: Partial<Record<'mobileSplitRatio' | 'splitRatio', number>>;
  }>();

  useEffect(() => {
    if (!sourceLink) setSelectionSizes(undefined);
  }, [sourceLink]);

  const [first, second] = layout[ratioKey] ?? [];

  const normalSize =
    Number.isFinite(first) && Number.isFinite(second) && first + second > 0
      ? Math.round((100 * first) / (first + second))
      : stacked
        ? 50
        : 75;

  const saved =
    sourceLink && selectionSizes?.request === sourceLink
      ? (selectionSizes.ratios[ratioKey] ?? normalSize)
      : normalSize;

  const minimum = stacked ? workspacePaneMinHeight : paneMinimum;

  const { min, max } = workspaceResizeRange(
    stacked ? height : width,
    minimum,
    minimum
  );

  const size = Math.max(min, Math.min(max, saved));

  const secondPanel = layout.isSplit || sourceLink ? panels[1] : undefined;

  return (
    <Flex
      ref={split}
      w="100%"
      display={maximizedArea === 'bottom-panel' ? 'none' : 'flex'}
      flex="1"
      minW={0}
      minH={0}
      direction={stacked ? 'column' : 'row'}
    >
      <WorkspacePane
        panel={panels[0]}
        divisionColors={divisionColors}
        id={primaryId}
        basis={secondPanel ? workspacePaneBasis(size) : undefined}
      />
      {secondPanel && (
        <WorkspaceResizeHandle
          key={`${ratioKey}:${sourceLink ? 'selection' : 'workspace'}`}
          label="Resize workspace split"
          controls={primaryId}
          vertical={!stacked}
          value={size}
          min={min}
          max={max}
          onCommit={(next) => {
            if (sourceLink)
              setSelectionSizes((previous) => ({
                request: sourceLink,
                ratios: {
                  ...(previous?.request === sourceLink ? previous.ratios : {}),
                  [ratioKey]: next,
                },
              }));
            else updateLayout({ [ratioKey]: [next, 100 - next] });
          }}
        />
      )}
      {secondPanel && (
        <WorkspacePane panel={secondPanel} divisionColors={divisionColors} />
      )}
    </Flex>
  );
}
