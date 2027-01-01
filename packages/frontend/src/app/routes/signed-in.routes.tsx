import { Navigate, Route } from 'react-router-dom';
import type { ReactElement } from 'react';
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
import { GamesDashboard } from '@/features/games/GamesDashboard';
import { Features } from '../Features';
import type { WindowApp, WindowAppRegistry } from '../windows/types';

export const explorerRoute = 'library';

export type WindowRouteContributions = Readonly<
  Record<string, { window: WindowApp; element: ReactElement }>
>;

export type SignedInLayoutProps = {
  pathname: string;
  windowApps: WindowAppRegistry;
  animateWindow: boolean;
  preparingPath?: string;
};

export function signedInRoutes(windowContributions: WindowRouteContributions) {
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

      {Object.entries(windowContributions).map(([key, { window, element }]) => (
        <Route key={key} path={window.route} element={element} />
      ))}
      <Route path="features" element={<Features />}>
        <Route index element={<Navigate to="family-tree" />} />
        <Route path="family-tree" element={<FamilyTree />}></Route>
        <Route path="apps" element={<AppsDashboard />} />
        <Route path="games" element={<GamesDashboard />} />
      </Route>
    </>
  );
}
