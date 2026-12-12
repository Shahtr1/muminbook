import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import type { SuhufPosition } from '../types';
import { positionKey, type PositionIdentity } from '../workspacePositionKey';

export function useWorkspacePosition(
  identity: PositionIdentity,
  legacyOffset?: number,
  legacyIdentity?: PositionIdentity
) {
  const { suhuf, getLocalPosition, recordPosition } =
    useSuhufWorkspaceContext();
  const key = positionKey(identity);
  const positions = suhuf.config?.positions;
  const position =
    getLocalPosition(key) ??
    positions?.[key] ??
    (legacyIdentity && positions?.[positionKey(legacyIdentity)]) ??
    (legacyOffset ? { id: 'legacy-offset', offset: legacyOffset } : undefined);
  const savePosition = useCallback(
    (next: SuhufPosition) => recordPosition(key, next),
    [key, recordPosition]
  );

  return { position, savePosition };
}
