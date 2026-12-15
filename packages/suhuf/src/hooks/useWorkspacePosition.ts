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
  const { suhuf, getLocalPosition } = useSuhufWorkspaceContext();
  const key = positionKey(identity);
  const positions = suhuf.config?.positions;
  const position =
    getLocalPosition(key) ??
    findSavedPosition(positions, identity, legacyIdentities) ??
    (legacyOffset ? { id: 'legacy-offset', offset: legacyOffset } : undefined);
  // Temporarily disable scroll-driven config writes while measuring reader lag.
  const savePosition = (_next: SuhufPosition) => undefined;

  return { position, savePosition };
}
