import { useQueryClient } from '@tanstack/react-query';
import { isAndroidApp } from '../platform/platform';
import { AppRoutes } from '../routes';
import { SignedInLayout } from '../routes/SignedInLayout';
import { AppPlaybackProvider } from '../window-apps/sada/AppPlaybackProvider';
import { SadaRoute } from '../window-apps/sada/SadaRoute';
import { useSadaWindowApp } from '../window-apps/sada/hooks/useSadaWindowApp';
import { SuhufRoute } from '../window-apps/suhuf/SuhufRoute';
import { useSuhufWindowApp } from '../window-apps/suhuf/hooks/useSuhufWindowApp';
import { windowsQueryKey } from '../windows/window.service';

export function AppRouteComposition() {
  const sada = useSadaWindowApp();
  const queryClient = useQueryClient();
  const refreshWindows = () =>
    queryClient.invalidateQueries({ queryKey: windowsQueryKey });
  const suhuf = useSuhufWindowApp(refreshWindows);

  return (
    <AppRoutes
      signedInLayout={SignedInLayout}
      wrapRoutes={
        isAndroidApp
          ? (routes) => <AppPlaybackProvider>{routes}</AppPlaybackProvider>
          : undefined
      }
      windowContributions={{
        Suhuf: {
          window: suhuf,
          element: <SuhufRoute onSuhufRenamed={refreshWindows} />,
        },
        Sada: { window: sada, element: <SadaRoute /> },
      }}
    />
  );
}
