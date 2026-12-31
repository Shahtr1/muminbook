import { Loader } from '@muminbook/web/ui/Loader';
import { lazy, Suspense } from 'react';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import type { Direction } from '../../types';
import { legacyPanePositions } from '../../workspace/workspacePositionKey';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';

const DocumentFile = lazy(() =>
  import('./DocumentFile').then(({ DocumentFile }) => ({
    default: DocumentFile,
  }))
);

export function FilePreview({
  id,
  name,
  direction,
}: {
  id: string;
  name: string;
  direction: Direction;
}) {
  const identity = ['file', id];
  const { clearConnectionSelection } = useSuhufWorkspaceContext();
  const { position, savePosition } = useWorkspacePosition(
    identity,
    undefined,
    legacyPanePositions(direction, identity)
  );
  return (
    <Suspense fallback={<Loader />}>
      <DocumentFile
        id={id}
        name={name}
        direction={direction}
        position={position}
        onPositionChange={savePosition}
        onTextSelection={clearConnectionSelection}
      />
    </Suspense>
  );
}
