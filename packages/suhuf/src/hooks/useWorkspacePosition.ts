import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';
import {
  positionKey,
  type PositionIdentity,
} from '../workspace/workspacePositionKey';

export function useWorkspacePosition(identity: PositionIdentity) {
  const { suhuf, getLocalPosition, recordPosition } =
    useSuhufWorkspaceContext();
  const key = positionKey(identity);
  const positions = suhuf.config?.positions;
  const position = getLocalPosition(key) ?? positions?.[key];
  const savePosition = useCallback(
    (next: Parameters<typeof recordPosition>[1]) =>
      recordPosition(key, next, next.id.startsWith('hadith-')),
    [key, recordPosition]
  );

  return { position, savePosition };
}
