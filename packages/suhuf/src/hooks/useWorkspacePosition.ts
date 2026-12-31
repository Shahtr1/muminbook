import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';
import {
  findSavedPosition,
  positionKey,
  type PositionIdentity,
} from '../workspace/workspacePositionKey';

export function useWorkspacePosition(
  identity: PositionIdentity,
  legacyOffset?: number,
  legacyIdentities?: PositionIdentity[]
) {
  const { suhuf, getLocalPosition, recordPosition } =
    useSuhufWorkspaceContext();
  const key = positionKey(identity);
  const positions = suhuf.config?.positions;
  const position =
    getLocalPosition(key) ??
    findSavedPosition(positions, identity, legacyIdentities) ??
    (legacyOffset ? { id: 'legacy-offset', offset: legacyOffset } : undefined);
  const savePosition = useCallback(
    (next: Parameters<typeof recordPosition>[1]) =>
      recordPosition(key, next, next.id.startsWith('hadith-')),
    [key, recordPosition]
  );

  return { position, savePosition };
}
