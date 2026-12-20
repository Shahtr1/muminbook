import type { WorkspaceWindow } from './types';
import API from '@/lib/api/apiClient';

export const windowsQueryKey = ['windows'] as const;

export const getWindows = (signal?: AbortSignal) =>
  signal
    ? API.get<WorkspaceWindow[]>('/windows', { signal })
    : API.get<WorkspaceWindow[]>('/windows');
export const deleteWindow = (id: string) => API.delete(`/windows/${id}`);
