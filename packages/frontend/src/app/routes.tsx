import { Route, Routes } from 'react-router-dom';
import { usePreloadLibraryBookCovers } from './explorer/hooks/usePreloadLibraryBookCovers';
import { useWindowApps } from './windows/hooks/useWindowApps';
import { isAndroidApp } from './platform/platform';
import { SignedInLayout } from './routes/SignedInLayout';
import { usePresentedWindowLocation } from './windows/hooks/usePresentedWindowLocation';
import { AppPlaybackProvider } from './sada/AppPlaybackProvider';
import { adminRoutes } from './routes/admin.routes';
import { androidRoutes } from './routes/android.routes';
import { authRoutes } from './routes/auth.routes';
import { legalRoutes } from './routes/legal.routes';
import { explorerRoute, signedInRoutes } from './routes/signed-in.routes';

export function AppRoutes() {
  const { windowApps, refreshWindows } = useWindowApps();

  const {
    location: { pathname },
    animateWindow,
    preparingPath,
  } = usePresentedWindowLocation(windowApps);

  usePreloadLibraryBookCovers(pathname, `/${explorerRoute}`);

  const routes = (
    <Routes>
      {isAndroidApp && androidRoutes}

      <Route
        path="/"
        element={
          <SignedInLayout
            pathname={pathname}
            windowApps={windowApps}
            animateWindow={animateWindow}
            preparingPath={preparingPath}
          />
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
    <AppPlaybackProvider>{routes}</AppPlaybackProvider>
  ) : (
    routes
  );
}
