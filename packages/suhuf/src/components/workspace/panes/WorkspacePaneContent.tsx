import { Loader } from '@muminbook/web/ui/Loader';
import { lazy, Suspense } from 'react';
import { useWorkspacePosition } from '../../../hooks/useWorkspacePosition';
import {
  legacyPanePositions,
  panelPositionIdentity,
} from '../../../workspace/workspacePositionKey';
import { getActivePaneTab } from '../../../workspace/workspaceTabs';
import { WelcomePanel } from '../../panels/WelcomePanel';
import { FilePreview } from '../FilePreview';
import { WorkspaceBookPane } from './WorkspaceBookPane';
import type { WorkspacePaneContentProps } from './workspacePaneTypes';

const EditorViewPanel = lazy(() =>
  import('../../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

export function WorkspacePaneContent({
  panel,
  width,
  divisionColors,
  onDestinationSelect,
}: WorkspacePaneContentProps) {
  const identity = panelPositionIdentity(panel);
  const { position, savePosition } = useWorkspacePosition(
    identity,
    panel.scrollPosition,
    legacyPanePositions(panel.direction, identity)
  );

  if (panel.fileType === 'reading' && panel.source) {
    return (
      <WorkspaceBookPane
        panel={panel}
        source={panel.source}
        width={width}
        divisionColors={divisionColors}
        onDestinationSelect={onDestinationSelect}
        position={position}
        savePosition={savePosition}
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
