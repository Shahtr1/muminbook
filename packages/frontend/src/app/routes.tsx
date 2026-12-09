import {
  Navigate,
  Route,
  Routes,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import Login from '../features/auth/pages/Login';
import Register from '../features/auth/pages/Register';
import VerifyEmail from '../features/auth/pages/VerifyEmail';
import ForgotPassword from '../features/auth/pages/ForgotPassword';
import { ResetPassword } from '@/features/auth/pages/ResetPassword';
import { AppContainer } from './AppContainer';
import { RequireSession } from './RequireSession';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { Terms } from '@/features/legal/Terms';
import { Cookies } from '@/features/legal/Cookies';
import { PrivacyPolicy } from '@/features/legal/PrivacyPolicy';
import ReverifyEmail from '@/features/auth/pages/ReverifyEmail';
import { Forbidden } from '@/features/admin/Forbidden';
import { Features } from '@/app/Features';
import { FamilyTree } from '@/features/family-tree/FamilyTree';
import AdminGuard from '@/features/admin/AdminGuard';
import { Admin } from '@/features/admin/Admin';
import { SuperBoard } from '@/features/admin/SuperBoard';
import { AdminFamilyTree } from '@/features/admin/AdminFamilyTree';
import { BookCatalog } from '@/features/explorer/pages/BookCatalog';
import { LibraryLayout } from '@/features/explorer/pages/LibraryLayout';
import { MyFilesPage } from '@/features/explorer/pages/MyFilesPage';
import { TrashPage } from '@/features/explorer/pages/TrashPage';
import { Suhuf } from '@/features/suhuf/Suhuf';
import { useRenameSuhuf } from '@/features/suhuf/hooks/useRenameSuhuf';
import { isAndroidApp } from '@/app/platform/platform';
import { SoundCreditsPage } from '@/features/prayers/SoundCreditsPage';
import { PrayersPage } from '@/features/prayers/PrayersPage';
import { suhufRoute, useOpenSuhuf } from './suhuf/hooks/useOpenSuhuf';
import { windowsQueryKey } from './windows/window.service';

function SuhufRoute({ onSuhufRenamed }: { onSuhufRenamed: () => void }) {
  const headerSlot = useOutletContext<HTMLDivElement | null>();
  const { id } = useParams<'id'>();
  const openNewSuhuf = useOpenSuhuf();
  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onSuhufRenamed={onSuhufRenamed}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
      workspaceHeight="calc(100dvh - var(--app-bottom-bar-height, 0px) - 30px)"
    />
  );
}

export function AppRoutes() {
  const queryClient = useQueryClient();
  const refreshWindows = () => {
    void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
  };
  const { mutate: renameSuhuf } = useRenameSuhuf(refreshWindows);

  return (
    <Routes>
      {isAndroidApp && <Route path="/prayers" element={<PrayersPage />} />}
      {isAndroidApp && (
        <Route path="/prayers/sound-credits" element={<SoundCreditsPage />} />
      )}
      <Route
        path="/"
        element={
          <RequireSession>
            <AppContainer
              windowApps={{
                Suhuf: {
                  route: suhufRoute,
                  rename: (id, title) => renameSuhuf({ id, title }),
                  contentQueryKey: (id) => ['suhuf', id],
                },
              }}
            />
          </RequireSession>
        }
      >
        {/* USER ROUTES */}

        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />}></Route>

        <Route path="library">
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

        <Route path="features" element={<Features />}>
          <Route index element={<Navigate to="family-tree" />} />
          <Route path="family-tree" element={<FamilyTree />}></Route>
        </Route>

        <Route element={<AdminGuard />}>
          <Route path="admin" element={<Admin />}>
            {/* ADMIN ROUTES */}
            <Route index element={<Navigate to="superboard" />} />
            <Route path="superboard" element={<SuperBoard />}></Route>
            <Route path="features">
              <Route index element={<Navigate to="family-tree" />} />
              <Route path="family-tree" element={<AdminFamilyTree />} />
            </Route>
          </Route>
        </Route>
      </Route>

      {/* AUTH ROUTES */}

      <Route path="login" element={<Login />}></Route>
      <Route path="register" element={<Register />}></Route>
      <Route path="forbidden" element={<Forbidden />}></Route>
      <Route path="email/verify/:code" element={<VerifyEmail />}></Route>
      <Route path="email/reverify" element={<ReverifyEmail />}></Route>
      <Route path="password/forgot" element={<ForgotPassword />}></Route>
      <Route path="password/reset" element={<ResetPassword />}></Route>

      {/* COMPANY ROUTES */}

      <Route path="terms" element={<Terms />} />
      <Route path="cookies" element={<Cookies />} />
      <Route path="privacy-policy" element={<PrivacyPolicy />} />
    </Routes>
  );
}
