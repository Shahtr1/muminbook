import type { Suhuf, SuhufConfig } from '@/features/suhuf/types';
import API from '@/lib/api/apiClient';

export const createSuhuf = (data?: { title?: string }) =>
  API.post<{ suhufId: string; windowId: string }>('/suhuf', data);
export const getSuhuf = (id: string) => API.get<Suhuf>(`/suhuf/${id}`);
export const renameSuhuf = (data: { id: string; title: string }) =>
  API.patch(`/suhuf/${data.id}/rename`, data);
export const updateSuhufConfig = (id: string, data: SuhufConfig) =>
  API.patch(`/suhuf/${id}/config`, data);
