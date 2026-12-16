import { useCallback, useEffect, useRef } from 'react';
import type { SuhufConfig, SuhufPosition } from '../types';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';

export function useWorkspaceConfig(id: string) {
  const { mutate } = useUpdateSuhufConfig(id);
  const localPositions = useRef<Record<string, SuhufPosition>>({});
  const dirtyPositions = useRef<Record<string, SuhufPosition>>({});

  const saveConfig = useCallback(
    (patch?: SuhufConfig) => {
      if (patch) mutate(patch);
    },
    [mutate]
  );

  const savePositions = useCallback(
    (keys?: string[], patch?: SuhufConfig) => {
      const selectedKeys = keys ?? Object.keys(dirtyPositions.current);
      const positions: Record<string, SuhufPosition> = {};
      for (const key of selectedKeys) {
        const position = dirtyPositions.current[key];
        if (!position) continue;
        positions[key] = position;
        delete dirtyPositions.current[key];
      }
      if (!Object.keys(positions).length) {
        if (patch) mutate(patch);
        return;
      }
      mutate(
        { ...patch, positions: { ...positions, ...patch?.positions } },
        {
          onError: () => {
            dirtyPositions.current = {
              ...positions,
              ...dirtyPositions.current,
            };
          },
        }
      );
    },
    [mutate]
  );

  const recordPosition = useCallback((key: string, position: SuhufPosition) => {
    localPositions.current[key] = position;
    dirtyPositions.current[key] = position;
  }, []);

  useEffect(() => {
    const flushPositions = () => {
      savePositions();
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flushPositions();
    };
    document.addEventListener('visibilitychange', flushWhenHidden);
    window.addEventListener('pagehide', flushPositions);
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden);
      window.removeEventListener('pagehide', flushPositions);
      flushPositions();
    };
  }, [savePositions]);

  return {
    saveConfig,
    savePositions,
    recordPosition,
    getLocalPosition: (key: string) => localPositions.current[key],
  };
}
