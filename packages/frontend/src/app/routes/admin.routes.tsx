import { lazy, Suspense } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { Loader } from '@muminbook/web/ui/Loader';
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
} from '@muminbook/admin';
import AdminGuard from '../admin/AdminGuard';

const UiStudio = lazy(() => import('../admin/UiStudioRoute'));

export const adminRoutes = (
  <Route element={<AdminGuard />}>
    <Route path="admin" element={<Admin />}>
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
            fallback={<Loader role="status" aria-label="Loading UI Studio" />}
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
);
