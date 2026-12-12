import { useCallback, useEffect, useRef } from 'react';
import type { SuhufConfig, SuhufPosition } from '../types';
import { useUpdateSuhufConfig } from './useUpdateSuhufConfig';

export function useWorkspaceConfig(id: string) {
  const { mutate } = useUpdateSuhufConfig(id);
  const localPositions = useRef<Record<string, SuhufPosition>>({});
  const pending = useRef<Record<string, SuhufPosition>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const saveConfig = useCallback(
    (patch?: SuhufConfig) => {
      clearTimeout(timer.current);
      const positions = pending.current;
      pending.current = {};
      if (Object.keys(positions).length) {
        mutate({ ...patch, positions: { ...positions, ...patch?.positions } });
      } else if (patch) {
        mutate(patch);
      }
    },
    [mutate]
  );

  const recordPosition = useCallback(
    (key: string, position: SuhufPosition) => {
      localPositions.current[key] = position;
      pending.current[key] = position;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => saveConfig(), 300);
    },
    [saveConfig]
  );

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') saveConfig();
    };
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden);
      saveConfig();
    };
  }, [saveConfig]);

  return {
    saveConfig,
    recordPosition,
    getLocalPosition: (key: string) => localPositions.current[key],
  };
}
