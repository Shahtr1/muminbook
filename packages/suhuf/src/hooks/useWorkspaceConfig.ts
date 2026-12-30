import { useCallback, useEffect, useRef } from 'react';
import type { SuhufConfig, SuhufPosition } from '../types';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';

export function useWorkspaceConfig(id: string) {
  const { mutate, mutateAsync } = useUpdateSuhufConfig(id);
  const localPositions = useRef<Record<string, SuhufPosition>>({});
  const dirtyPositions = useRef<Record<string, SuhufPosition>>({});
  const timedPositions = useRef(new Set<string>());
  const positionTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pendingAyah = useRef<number>(undefined);
  const ayahTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const saveConfig = useCallback(
    (patch?: SuhufConfig, waitForSave = false) => {
      if (!patch) return;
      if (waitForSave) return mutateAsync(patch);
      mutate(patch);
    },
    [mutate, mutateAsync]
  );

  const savePositions = useCallback(
    (keys?: string[], patch?: SuhufConfig, waitForSave = false) => {
      const selectedKeys = keys ?? Object.keys(dirtyPositions.current);
      const positions: Record<string, SuhufPosition> = {};
      for (const key of selectedKeys) {
        const position = dirtyPositions.current[key];
        if (!position) continue;
        positions[key] = position;
        delete dirtyPositions.current[key];
        timedPositions.current.delete(key);
      }
      if (!Object.keys(positions).length) return saveConfig(patch, waitForSave);
      const next = {
        ...patch,
        positions: { ...positions, ...patch?.positions },
      };
      const restore = () => {
        dirtyPositions.current = { ...positions, ...dirtyPositions.current };
      };
      if (waitForSave) {
        return mutateAsync(next).catch((error: unknown) => {
          restore();
          throw error;
        });
      }
      mutate(next, { onError: restore });
    },
    [mutate, mutateAsync, saveConfig]
  );

  const recordPosition = useCallback(
    (key: string, position: SuhufPosition, saveWhenIdle?: boolean) => {
      const previous = localPositions.current[key];
      if (
        previous?.id === position.id &&
        previous.uuid === position.uuid &&
        previous.word === position.word &&
        previous.offset === position.offset
      )
        return;
      localPositions.current[key] = position;
      dirtyPositions.current[key] = position;
      if (!saveWhenIdle) return;
      timedPositions.current.add(key);
      clearTimeout(positionTimer.current);
      positionTimer.current = setTimeout(
        () => savePositions([...timedPositions.current]),
        350
      );
    },
    [savePositions]
  );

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
      clearTimeout(positionTimer.current);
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
