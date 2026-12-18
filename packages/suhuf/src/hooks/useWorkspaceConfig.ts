import { useCallback, useEffect, useRef } from 'react';
import type { SuhufConfig, SuhufPosition } from '../types';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';

export function useWorkspaceConfig(id: string) {
  const { mutate } = useUpdateSuhufConfig(id);
  const localPositions = useRef<Record<string, SuhufPosition>>({});
  const dirtyPositions = useRef<Record<string, SuhufPosition>>({});
  const pendingAyah = useRef<number>(undefined);
  const ayahTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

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

  const takeRecitationAyah = useCallback(() => {
    clearTimeout(ayahTimer.current);
    const ayah = pendingAyah.current;
    pendingAyah.current = undefined;
    return ayah;
  }, []);
  const getPendingRecitationAyah = useCallback(() => pendingAyah.current, []);

  const recordRecitationAyah = useCallback(
    (ayah: number) => {
      pendingAyah.current = ayah;
      clearTimeout(ayahTimer.current);
      ayahTimer.current = setTimeout(() => {
        const recitationAyah = takeRecitationAyah();
        if (recitationAyah !== undefined) saveConfig({ recitationAyah });
      }, 250);
    },
    [saveConfig, takeRecitationAyah]
  );

  useEffect(() => {
    const flushPositions = () => {
      const recitationAyah = takeRecitationAyah();
      savePositions(
        undefined,
        recitationAyah === undefined ? undefined : { recitationAyah }
      );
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
  }, [savePositions, takeRecitationAyah]);

  return {
    saveConfig,
    savePositions,
    recordPosition,
    recordRecitationAyah,
    getPendingRecitationAyah,
    getLocalPosition: (key: string) => localPositions.current[key],
  };
}
