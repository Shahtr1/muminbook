import { lazy, Suspense, useEffect } from 'react';
import {
  matchPath,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Loader } from '@muminbook/web/ui/Loader';
import Login from '../features/auth/pages/Login';
import Register from '../features/auth/pages/Register';
import VerifyEmail from '../features/auth/pages/VerifyEmail';
import ForgotPassword from '../features/auth/pages/ForgotPassword';
import { ResetPassword } from '@/features/auth/pages/ResetPassword';
import { RecoverEmailPage } from '@/features/auth/pages/RecoverEmailPage';
import { AppContainer } from './AppContainer';
import { RequireSession } from './RequireSession';
import { useWindowApps } from './hooks/useWindowApps';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { QiblaCompassPage } from '@/features/dashboard/QiblaCompassPage';
import { Terms } from '@/features/legal/Terms';
import { Cookies } from '@/features/legal/Cookies';
import { PrivacyPolicy } from '@/features/legal/PrivacyPolicy';
import ReverifyEmail from '@/features/auth/pages/ReverifyEmail';

import { Features } from '@/app/Features';
import { FamilyTree } from '@/features/family-tree/FamilyTree';
import { AppsDashboard } from '@/features/apps/AppsDashboard';
import AdminGuard from './admin/AdminGuard';
import {
  Admin,
  AdminConfigPage,
  SuperBoard,
  SuperBoardAnalytics,
  PerformanceDashboard,
  AdminFamilyTree,
  AdminUsers,
  AdminInvitationsPage,
  AdminUserDetailsPage,
  Forbidden,
} from '@muminbook/admin';
import { ProfilePage } from '@/features/account/ProfilePage';
import { AccountSettingsPage } from '@/features/account/AccountSettingsPage';
import { DeactivatedAccountPage } from '@/features/account/DeactivatedAccountPage';
import { BookCatalog, preloadBookCovers } from '@muminbook/explorer';
import { LibraryLayout } from '@muminbook/explorer';
import { MyFilesPage } from '@muminbook/explorer';
import { TrashPage } from '@muminbook/explorer';
import { ExplorerIntegration } from './explorer/ExplorerIntegration';
import { isAndroidApp } from '@/app/platform/platform';
import { SoundCreditsPage } from '@/features/prayers/SoundCreditsPage';
import { PrayersPage } from '@/features/prayers/PrayersPage';
import { SuhufRoute } from './suhuf/SuhufRoute';
import { suhufRoute } from './suhuf/hooks/useOpenSuhuf';
import { getWindowAppForPath } from './windows/getWindowAppForPath';
import { usePresentedWindowLocation } from './windows/hooks/usePresentedWindowLocation';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import { WindowAudioActivityProvider } from '@muminbook/web/ui/windows/WindowAudioActivityProvider';
import { AccountPlaybackProvider } from './sada/AccountPlaybackProvider';
import { SadaRoute } from './sada/SadaRoute';
import { androidSadaDownloadsPath, sadaRoute } from './sada/sadaPaths';
import { AndroidSadaDownloadsRoute } from './sada/AndroidSadaDownloadsRoute';
import { AndroidSuhufDownloadsRoute } from './suhuf/AndroidSuhufDownloadsRoute';
import { androidSuhufDownloadsPath } from './suhuf/androidSuhufPaths';

const UiStudio = lazy(() => import('./admin/UiStudioRoute'));
const explorerRoute = 'library';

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
      {isAndroidApp && (
        <Route
          path={androidSuhufDownloadsPath}
          element={<AndroidSuhufDownloadsRoute />}
        />
      )}
      {isAndroidApp && (
        <Route
          path={androidSadaDownloadsPath}
          element={<AndroidSadaDownloadsRoute />}
        />
      )}
      {isAndroidApp && <Route path="/prayers" element={<PrayersPage />} />}
      {isAndroidApp && (
        <Route path="/prayers/qibla" element={<QiblaCompassPage />} />
      )}
      {isAndroidApp && (
        <Route path="/prayers/sound-credits" element={<SoundCreditsPage />} />
      )}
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
        {/* USER ROUTES */}

        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />}></Route>
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings-and-privacy" element={<AccountSettingsPage />} />
        <Route
          path="edit-profile"
          element={<Navigate to="/profile" replace />}
        />

        <Route path={explorerRoute}>
          <Route index element={<Navigate to="books" replace />} />
          <Route element={<LibraryLayout />}>
            <Route path="books" element={<BookCatalog />} />
            <Route path="my-files/*" element={<MyFilesPage />} />
            <Route path="trash/*" element={<TrashPage />} />
          </Route>
        </Route>

        <Route
          path={suhufRoute}
          element={<SuhufRoute onSuhufRenamed={refreshWindows} />}
        />
        <Route path={sadaRoute} element={<SadaRoute />} />
        <Route path="features" element={<Features />}>
          <Route index element={<Navigate to="family-tree" />} />
          <Route path="family-tree" element={<FamilyTree />}></Route>
          <Route path="apps" element={<AppsDashboard />} />
        </Route>

        <Route element={<AdminGuard />}>
          <Route path="admin" element={<Admin />}>
            {/* ADMIN ROUTES */}
            <Route index element={<Navigate to="superboard" replace />} />
            <Route path="superboard" element={<SuperBoard />}>
              <Route index element={<Navigate to="analytics" replace />} />
              <Route path="analytics" element={<SuperBoardAnalytics />} />
              <Route path="performance" element={<PerformanceDashboard />} />
            </Route>
            <Route path="users" element={<AdminUsers />} />
            <Route path="config" element={<AdminConfigPage />} />
            <Route path="invitations" element={<AdminInvitationsPage />} />
            <Route path="users/:id" element={<AdminUserDetailsPage />} />
            <Route
              path="ui-studio"
              element={
                <Suspense
                  fallback={
                    <Loader role="status" aria-label="Loading UI Studio" />
                  }
                >
                  <UiStudio />
                </Suspense>
              }
            />
            <Route path="features">
              <Route index element={<Navigate to="family-tree" />} />
              <Route path="family-tree" element={<AdminFamilyTree />} />
            </Route>
          </Route>
        </Route>
      </Route>

      {/* AUTH ROUTES */}

      <Route path="login" element={<Login />}></Route>
      <Route path="account/deactivated" element={<DeactivatedAccountPage />} />
      <Route path="register" element={<Register />}></Route>
      <Route path="forbidden" element={<Forbidden />}></Route>
      <Route path="email/verify/:code" element={<VerifyEmail />}></Route>
      <Route path="email/reverify" element={<ReverifyEmail />}></Route>
      <Route path="password/forgot" element={<ForgotPassword />}></Route>
      <Route path="password/reset" element={<ResetPassword />}></Route>
      <Route path="email/recovery" element={<RecoverEmailPage />} />

      {/* COMPANY ROUTES */}

      <Route path="terms" element={<Terms />} />
      <Route path="cookies" element={<Cookies />} />
      <Route path="privacy-policy" element={<PrivacyPolicy />} />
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
