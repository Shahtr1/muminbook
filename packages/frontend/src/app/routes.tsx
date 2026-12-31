import type { ComponentType, ReactElement } from 'react';
import { Route, Routes } from 'react-router-dom';
import { usePreloadLibraryBookCovers } from './explorer/hooks/usePreloadLibraryBookCovers';
import { isAndroidApp } from './platform/platform';
import { usePresentedWindowLocation } from './windows/hooks/usePresentedWindowLocation';
import { adminRoutes } from './routes/admin.routes';
import { androidRoutes } from './routes/android.routes';
import { authRoutes } from './routes/auth.routes';
import { legalRoutes } from './routes/legal.routes';
import {
  explorerRoute,
  signedInRoutes,
  type SignedInLayoutProps,
  type WindowRouteContributions,
} from './routes/signed-in.routes';
import type { WindowAppRegistry } from './windows/types';

export function AppRoutes({
  windowContributions,
  signedInLayout: SignedInLayout,
  wrapRoutes,
}: {
  windowContributions: WindowRouteContributions;
  signedInLayout: ComponentType<SignedInLayoutProps>;
  wrapRoutes?: (routes: ReactElement) => ReactElement;
}) {
  const windowApps: WindowAppRegistry = Object.fromEntries(
    Object.entries(windowContributions).map(([key, { window }]) => [
      key,
      window,
    ])
  );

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
        {signedInRoutes(windowContributions)}
        {adminRoutes}
      </Route>

      {authRoutes}
      {legalRoutes}
    </Routes>
  );
  return wrapRoutes ? wrapRoutes(routes) : routes;
}
