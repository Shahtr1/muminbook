import type { Suhuf, SuhufConfig } from './types';
import API from '@muminbook/web/transport';

export const createSuhuf = (data?: { title?: string }) =>
  API.post<{ suhufId: string; windowId: string }>('/suhuf', data);
export const getSuhuf = (id: string) => API.get<Suhuf>(`/suhuf/${id}`);
export const renameSuhuf = (data: { id: string; title: string }) =>
  API.patch(`/suhuf/${data.id}/rename`, data);
export const updateSuhufConfig = (id: string, data: SuhufConfig) =>
  API.patch<Suhuf>(`/suhuf/${id}/config`, data);
