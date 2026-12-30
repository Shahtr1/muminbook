import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { matchPath } from 'react-router-dom';
import { AppContainer } from '../AppContainer';
import { ExplorerIntegration } from '../explorer/ExplorerIntegration';
import { isAndroidApp } from '../platform/platform';
import { RequireSession } from '../RequireSession';
import { AppPlaybackProvider } from '../sada/AppPlaybackProvider';
import { getWindowAppForPath } from '../windows/getWindowAppForPath';
import type { WindowApp } from '../windows/types';
import { explorerRoute } from './signed-in.routes';

export function SignedInLayout({
  pathname,
  windowApps,
  animateWindow,
  preparingPath,
}: {
  pathname: string;
  windowApps: Partial<Record<string, WindowApp>>;
  animateWindow: boolean;
  preparingPath?: string;
}) {
  const windowApp = getWindowAppForPath(windowApps, pathname);
  const appearance = windowApp
    ? {
        ...windowApp.appearance,
        loadingIcon:
          windowApp.appearance?.loadingIcon ?? windowApp.identity.icon,
      }
    : undefined;
  const explorerBasePath = `/${explorerRoute}`;

  const shell = (
    <ExplorerIntegration basePath={explorerBasePath}>
      <AppContainer
        windowApps={windowApps}
        animateWindow={animateWindow}
        preparingPath={preparingPath}
        nonWindowAnalyticsApp={
          matchPath(`${explorerBasePath}/*`, pathname) ? 'explorer' : undefined
        }
      />
    </ExplorerIntegration>
  );

  return (
    <WindowAppearanceContext.Provider value={appearance}>
      <ModalProvider>
        <RequireSession>
          {isAndroidApp ? (
            shell
          ) : (
            <AppPlaybackProvider>{shell}</AppPlaybackProvider>
          )}
        </RequireSession>
      </ModalProvider>
    </WindowAppearanceContext.Provider>
  );
}
