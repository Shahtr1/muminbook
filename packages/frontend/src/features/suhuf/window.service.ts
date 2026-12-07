import type { WorkspaceWindow } from '@/features/suhuf/types';
import API from '@/lib/api/apiClient';

export const getWindows = () => API.get<WorkspaceWindow[]>('/windows');
export const deleteWindow = (id: string) => API.delete(`/windows/${id}`);
