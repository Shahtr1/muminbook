import type { AppsDashboardConfig, ProductLimits } from '@muminbook/core';

export interface User {
  _id: string;
  email: string;
  firstname: string;
  lastname: string;
  roles: string[];
  dateOfBirth?: string;
  gender?: 'male' | 'female';
  verified?: boolean;
  backupEmail?: string;
  backupPending?: boolean;
  productLimits?: ProductLimits;
  appsDashboard?: Partial<AppsDashboardConfig>;
}

export const needsSecurityAttention = (user?: User) =>
  user?.verified === false || (user?.verified === true && !user.backupEmail);

export interface Session {
  _id: string;
  userAgent?: string;
  createdAt: string;
  email: string;
  isCurrent: boolean;
}
