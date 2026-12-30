import { Navigate, Route } from 'react-router-dom';
import {
  BookCatalog,
  LibraryLayout,
  MyFilesPage,
  TrashPage,
} from '@muminbook/explorer';
import { AccountSettingsPage } from '@/features/account/AccountSettingsPage';
import { ProfilePage } from '@/features/account/ProfilePage';
import { AppsDashboard } from '@/features/apps/AppsDashboard';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { FamilyTree } from '@/features/family-tree/FamilyTree';
import { Features } from '../Features';
import { SadaRoute } from '../sada/SadaRoute';
import { sadaRoute } from '../sada/sadaPaths';
import { SuhufRoute } from '../suhuf/SuhufRoute';
import { suhufRoute } from '../suhuf/hooks/useOpenSuhuf';

export const explorerRoute = 'library';

export function signedInRoutes(onSuhufRenamed: () => void | Promise<void>) {
  return (
    <>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<Dashboard />}></Route>
      <Route path="profile" element={<ProfilePage />} />
      <Route path="settings-and-privacy" element={<AccountSettingsPage />} />
      <Route path="edit-profile" element={<Navigate to="/profile" replace />} />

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
        element={<SuhufRoute onSuhufRenamed={onSuhufRenamed} />}
      />
      <Route path={sadaRoute} element={<SadaRoute />} />
      <Route path="features" element={<Features />}>
        <Route index element={<Navigate to="family-tree" />} />
        <Route path="family-tree" element={<FamilyTree />}></Route>
        <Route path="apps" element={<AppsDashboard />} />
      </Route>
    </>
  );
}
