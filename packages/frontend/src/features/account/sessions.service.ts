import type { Session } from '@/features/account/types';
import API from '../../lib/api/apiClient';

export const getSessions = () => API.get<Session[]>('/admin/sessions');
export const deleteSession = (id: string) =>
  API.delete(`/admin/sessions/${id}`);
