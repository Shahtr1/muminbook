import API, { endNativeSession } from '../../lib/api/apiClient';
import { isNativeApp } from '@/app/platform/platform';

export const login = (data) =>
  API.post<{ accountStatus?: 'deactivated'; message?: string }>(
    '/auth/login',
    data
  );
export const logout = () =>
  isNativeApp
    ? endNativeSession(() =>
        API.post('/auth/refresh/logout', undefined, { timeout: 5000 })
      )
    : API.post('/auth/refresh/logout');
export const register = (data) => API.post('/auth/register', data);
export const verifyEmail = (verificationCode: string) =>
  API.post('/auth/email/verify', { verificationCode });
export const reverifyEmail = (email) =>
  API.post('/auth/email/reverify', { email });
export const sendPasswordResetEmail = (email) =>
  API.post('/auth/password/forgot', { email });
export const resetPassword = ({ verificationCode, password }) =>
  API.post('/auth/password/reset', { verificationCode, password });
