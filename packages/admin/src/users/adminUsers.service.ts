import API from '@muminbook/web/transport';

export type AdminUser = {
  _id: string;
  firstname: string;
  lastname: string;
  email: string;
  verified: boolean;
  roles: string[];
  accountStatus: string;
  accountStatusChangedAt?: string;
  createdAt: string;
  lastSignInAt?: string;
};

export type AdminUserDetails = AdminUser & {
  dateOfBirth?: string;
  gender?: string;
  sessions: Array<{
    _id: string;
    userAgent?: string;
    createdAt: string;
    expiresAt: string;
  }>;
};

export const getAdminUsers = async (
  params: URLSearchParams,
  signal: AbortSignal
) => {
  return API.get<{ users: AdminUser[]; page: number; hasNextPage: boolean }>(
    '/admin/users',
    { params, signal }
  );
};

export const getAdminUser = async (id: string, signal: AbortSignal) => {
  return API.get<AdminUserDetails>(`/admin/users/${encodeURIComponent(id)}`, {
    signal,
  });
};

export const formatAccountDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value)
      )
    : 'Unknown';

const accountDateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatAccountDateTime(value?: string) {
  return value ? accountDateTime.format(new Date(value)) : 'Unknown';
}

type AuditEntry = {
  _id: string;
  actorId: string;
  action: string;
  outcome: string;
  reason?: string;
  createdAt: string;
};

export const getAdminAudit = (id: string, signal: AbortSignal) =>
  API.get<AuditEntry[]>(`/admin/users/${encodeURIComponent(id)}/audit`, {
    signal,
  });

export const runAdminAction = (id: string, action: string) =>
  API.post(
    `/admin/users/${encodeURIComponent(id)}/actions/${encodeURIComponent(action)}`
  );
