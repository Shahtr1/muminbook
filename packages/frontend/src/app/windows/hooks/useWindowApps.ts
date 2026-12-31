import type { AnalyticsApp } from '@muminbook/core';
import { useQueryClient } from '@tanstack/react-query';
import { useSadaWindowApp } from '../../sada/hooks/useSadaWindowApp';
import { useSuhufWindowApp } from '../../suhuf/hooks/useSuhufWindowApp';
import type { WindowApp } from '../types';
import { windowsQueryKey } from '../window.service';

export function useWindowApps() {
  const sada = useSadaWindowApp();

  const queryClient = useQueryClient();

  const refreshWindows = () =>
    queryClient.invalidateQueries({ queryKey: windowsQueryKey });

  const suhuf = useSuhufWindowApp(refreshWindows);

  const windowApps = {
    Sada: sada,
    Suhuf: suhuf,
  } satisfies Record<
    string,
    WindowApp & { analyticsApp: Exclude<AnalyticsApp, 'explorer'> }
  >;

  return { windowApps, refreshWindows };
}
