import { useCallback, useEffect, useRef, useState } from 'react';
import type { SuhufConfig, SuhufPosition } from '../types';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';

const positionRecoveryKey = (id: string) => `suhuf:hadith-positions:${id}`;

export function clearSuhufPositionRecovery(id: string) {
  try {
    sessionStorage.removeItem(positionRecoveryKey(id));
  } catch {
    // Storage can be blocked by the browser.
  }
}

export function useWorkspaceConfig(id: string) {
  const { mutate, mutateAsync } = useUpdateSuhufConfig(id);
  const recoveryKey = positionRecoveryKey(id);
  const [recoveredPositions] = useState<Record<string, SuhufPosition>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(recoveryKey) ?? '{}');
    } catch {
      return {};
    }
  });
  const localPositions = useRef<Record<string, SuhufPosition>>({});
  const dirtyPositions = useRef<Record<string, SuhufPosition>>({});
  const hadithPositionKeys = useRef(new Set<string>());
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
      hadithPositionKeys.current.add(key);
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
    clearSuhufPositionRecovery(id);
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
    const flushOnPageHide = () => {
      const positions = Object.fromEntries(
        [...hadithPositionKeys.current].map((key) => [
          key,
          localPositions.current[key],
        ])
      );
      try {
        if (Object.keys(positions).length)
          sessionStorage.setItem(recoveryKey, JSON.stringify(positions));
      } catch {
        // The server save remains available.
      }
      flushPositions();
    };
    document.addEventListener('visibilitychange', flushWhenHidden);
    window.addEventListener('pagehide', flushOnPageHide);
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden);
      window.removeEventListener('pagehide', flushOnPageHide);
      flushPositions();
    };
  }, [id, recoveryKey, savePositions, takeRecitationAyah]);

  return {
    saveConfig,
    savePositions,
    recordPosition,
    recordRecitationAyah,
    getPendingRecitationAyah,
    getLocalPosition: (key: string) =>
      localPositions.current[key] ?? recoveredPositions[key],
  };
}
