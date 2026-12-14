import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import type { SuhufPosition } from '../types';
import {
  findSavedPosition,
  positionKey,
  type PositionIdentity,
} from '../workspacePositionKey';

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
    (next: SuhufPosition) => recordPosition(key, next),
    [key, recordPosition]
  );

  return { position, savePosition };
}
