import { useEffect } from 'react';
import { matchPath, Route, Routes, useLocation } from 'react-router-dom';
import { preloadBookCovers } from '@muminbook/explorer';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import { WindowAudioActivityProvider } from '@muminbook/web/ui/windows/WindowAudioActivityProvider';
import { AppContainer } from './AppContainer';
import { RequireSession } from './RequireSession';
import { useWindowApps } from './hooks/useWindowApps';
import { ExplorerIntegration } from './explorer/ExplorerIntegration';
import { isAndroidApp } from './platform/platform';
import { getWindowAppForPath } from './windows/getWindowAppForPath';
import { usePresentedWindowLocation } from './windows/hooks/usePresentedWindowLocation';
import { AccountPlaybackProvider } from './sada/AccountPlaybackProvider';
import { adminRoutes } from './routes/admin.routes';
import { androidRoutes } from './routes/android.routes';
import { authRoutes } from './routes/auth.routes';
import { legalRoutes } from './routes/legal.routes';
import { explorerRoute, signedInRoutes } from './routes/signed-in.routes';

export function AppRoutes() {
  const { pathname } = useLocation();
  const { windowApps, refreshWindows } = useWindowApps();
  const { location, animateWindow, preparingPath } =
    usePresentedWindowLocation(windowApps);
  const windowApp = getWindowAppForPath(windowApps, location.pathname);

  useEffect(() => {
    if (
      matchPath(`/${explorerRoute}`, pathname) ||
      matchPath(`/${explorerRoute}/books`, pathname)
    ) {
      preloadBookCovers();
    }
  }, [pathname]);

  const routes = (
    <Routes>
      {isAndroidApp && androidRoutes}
      <Route
        path="/"
        element={
          <WindowAppearanceContext.Provider
            value={
              windowApp
                ? {
                    ...windowApp.appearance,
                    loadingIcon:
                      windowApp.appearance?.loadingIcon ??
                      windowApp.identity.icon,
                  }
                : undefined
            }
          >
            <ModalProvider>
              <RequireSession>
                <SignedInPlayback>
                  <ExplorerIntegration basePath={`/${explorerRoute}`}>
                    <AppContainer
                      windowApps={windowApps}
                      animateWindow={animateWindow}
                      preparingPath={preparingPath}
                      nonWindowAnalyticsApp={
                        matchPath(`/${explorerRoute}/*`, location.pathname)
                          ? 'explorer'
                          : undefined
                      }
                    />
                  </ExplorerIntegration>
                </SignedInPlayback>
              </RequireSession>
            </ModalProvider>
          </WindowAppearanceContext.Provider>
        }
      >
        {signedInRoutes(refreshWindows)}
        {adminRoutes}
      </Route>

      {authRoutes}
      {legalRoutes}
    </Routes>
  );
  return isAndroidApp ? (
    <WindowAudioActivityProvider>
      <AccountPlaybackProvider>{routes}</AccountPlaybackProvider>
    </WindowAudioActivityProvider>
  ) : (
    routes
  );
}

function SignedInPlayback({ children }: { children: React.ReactNode }) {
  return isAndroidApp ? (
    children
  ) : (
    <WindowAudioActivityProvider>
      <AccountPlaybackProvider>{children}</AccountPlaybackProvider>
    </WindowAudioActivityProvider>
  );
}
