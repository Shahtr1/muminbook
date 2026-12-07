import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import Login from '../features/auth/pages/Login';
import Register from '../features/auth/pages/Register';
import VerifyEmail from '../features/auth/pages/VerifyEmail';
import ForgotPassword from '../features/auth/pages/ForgotPassword';
import { ResetPassword } from '../features/auth/pages/ResetPassword';
import { AppContainer } from './AppContainer';
import { Dashboard } from '../features/dashboard/Dashboard';
import { Helmet } from 'react-helmet-async';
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
import { FolderView } from '@/features/explorer/pages/FolderView';
import { ExplorerList } from '@/features/explorer/pages/ExplorerList';
import { RemoveTrailingSlash } from '@/app/navigation/RemoveTrailingSlash';
import { ExplorerLayout } from '@/features/explorer/pages/ExplorerLayout';
import { setNavigate } from '@/app/navigation/navigation.service';
import { Suhuf } from '@/features/suhuf/Suhuf';
import { isAndroidApp } from '@/app/platform/platform';
import { SoundCreditsPage } from '@/features/prayers/SoundCreditsPage';
import { PrayersPage } from '@/features/prayers/PrayersPage';

export function getPageTitleFromPath(pathname) {
  // Normalize non-string inputs
  if (typeof pathname !== 'string') {
    if (pathname == null) pathname = '';
    else pathname = String(pathname);
  }

  // Split and filter out empty segments (handle multiple/trailing slashes)
  const pathSegments = pathname.split('/').filter(Boolean);
  const mainPath = pathSegments.length > 0 ? pathSegments[0] : 'home';

  // Capitalize first letter and return
  return `${mainPath.charAt(0).toUpperCase() + mainPath.slice(1)}`;
}

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  const location = useLocation();

  const getPageTitle = () => {
    // Use the exported helper
    return getPageTitleFromPath(location.pathname);
  };

  return (
    <>
      <Helmet>
        <title>{getPageTitle()}</title>
      </Helmet>

      <RemoveTrailingSlash />

      <Routes>
        {isAndroidApp && <Route path="/prayers" element={<PrayersPage />} />}
        {isAndroidApp && (
          <Route path="/prayers/sound-credits" element={<SoundCreditsPage />} />
        )}
        <Route path="/" element={<AppContainer />}>
          {/*/////////////////////////////////////////*/}
          {/* USER ROUTES */}
          {/*/////////////////////////////////////////*/}

          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />}></Route>

          <Route path="reading" element={<ExplorerLayout />}>
            {/*/////////////////////////////////////////*/}
            {/* READING ROUTES */}
            {/*/////////////////////////////////////////*/}
            <Route index element={<ExplorerList />} />
            <Route path="my-files/*" element={<FolderView />} />
            <Route path="trash/*" element={<FolderView />} />
          </Route>

          <Route path="suhuf/:id" element={<Suhuf />} />

          <Route path="features" element={<Features />}>
            <Route index element={<Navigate to="family-tree" />} />
            <Route path="family-tree" element={<FamilyTree />}></Route>
          </Route>

          <Route element={<AdminGuard />}>
            <Route path="admin" element={<Admin />}>
              {/*/////////////////////////////////////////*/}
              {/* ADMIN ROUTES */}
              {/*/////////////////////////////////////////*/}
              <Route index element={<Navigate to="superboard" />} />
              <Route path="superboard" element={<SuperBoard />}></Route>
              <Route path="features">
                <Route index element={<Navigate to="family-tree" />} />
                <Route path="family-tree" element={<AdminFamilyTree />} />
              </Route>
            </Route>
          </Route>
        </Route>

        {/*/////////////////////////////////////////*/}
        {/* AUTH ROUTES */}
        {/*/////////////////////////////////////////*/}

        <Route path="login" element={<Login />}></Route>
        <Route path="register" element={<Register />}></Route>
        <Route path="forbidden" element={<Forbidden />}></Route>
        <Route path="email/verify/:code" element={<VerifyEmail />}></Route>
        <Route path="email/reverify" element={<ReverifyEmail />}></Route>
        <Route path="password/forgot" element={<ForgotPassword />}></Route>
        <Route path="password/reset" element={<ResetPassword />}></Route>

        {/*/////////////////////////////////////////*/}
        {/* COMPANY ROUTES */}
        {/*/////////////////////////////////////////*/}

        <Route path="terms" element={<Terms />} />
        <Route path="cookies" element={<Cookies />} />
        <Route path="privacy-policy" element={<PrivacyPolicy />} />
      </Routes>
    </>
  );
}

export default App;
