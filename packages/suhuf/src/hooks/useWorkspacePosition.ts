import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import type { SuhufPosition } from '../types';

type PositionIdentity = (string | number | undefined)[];

function positionKey(identity: PositionIdentity) {
  // Encode the identity so it is safe as a single key in a MongoDB field path.
  return Array.from(
    new TextEncoder().encode(JSON.stringify(identity)),
    (byte) => byte.toString(16).padStart(2, '0')
  ).join('');
}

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
