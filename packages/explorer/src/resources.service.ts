import type { Resource, ResourceInput } from './types';
import API from '@muminbook/web/transport';

export { getResources } from '@muminbook/web/files/resources';
export const isMyFilesEmpty = () =>
  API.get<boolean>('/resources/is-my-files-empty');
export const isTrashEmpty = () => API.get<boolean>('/resources/is-trash-empty');
export const getTrash = () => API.get<Resource[]>('/resources/trash');
export const createResource = (data: ResourceInput) =>
  API.post<Resource>('/resources', data);
export const renameResource = (data: { id: string; name: string }) =>
  API.patch(`/resources/${data.id}/rename`, data);
export const copyResource = (data: { id: string; destinationPath: string }) =>
  API.post(`/resources/${data.id}/copy`, data);
export const moveResource = (data: { id: string; destinationPath: string }) =>
  API.patch(`/resources/${data.id}/move`, data);
export const moveToTrash = (id: string) => API.patch(`/resources/${id}/trash`);
export const emptyTrash = () => API.delete(`/resources/trash`);
export const restoreAllFromTrash = () => API.patch(`/resources/restore`);
export const restoreFromTrash = (id: string) =>
  API.patch(`/resources/${id}/restore`);
export const deleteResource = (id: string) => API.delete(`/resources/${id}`);
export const getOverview = () =>
  API.get<{ pinned: Resource[]; quickAccess: Resource[] }>(
    `/resources/overview`
  );
export const updateAccess = (id: string) =>
  API.patch(`/resources/${id}/access`);
export const togglePin = (id: string) =>
  API.patch(`/resources/${id}/toggle-pin`);
