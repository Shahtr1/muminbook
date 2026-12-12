import { useCallback, useEffect, useRef } from 'react';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import type { SuhufPosition } from '../types';

export function useWorkspacePosition(
  identity: (string | number | undefined)[],
  legacyOffset?: number
) {
  const { suhuf, updatePositions } = useSuhufWorkspaceContext();
  // Encode the identity so it is safe as a single key in a MongoDB field path.
  const key = Array.from(
    new TextEncoder().encode(JSON.stringify(identity)),
    (byte) => byte.toString(16).padStart(2, '0')
  ).join('');
  const position =
    suhuf.config?.positions?.[key] ??
    (legacyOffset ? { id: 'legacy-offset', offset: legacyOffset } : undefined);
  const pending = useRef<SuhufPosition>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (!pending.current) return;
    updatePositions({ [key]: pending.current });
    pending.current = undefined;
  }, [key, updatePositions]);
  const savePosition = useCallback(
    (next: SuhufPosition) => {
      pending.current = next;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 300);
    },
    [flush]
  );

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flush();
    };
  }, [flush]);

  return { position, savePosition };
}
