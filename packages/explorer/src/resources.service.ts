import type { Resource } from './types';
import API from '@muminbook/web/transport';

export {
  copyResource,
  createResource,
  getResources,
  moveResource,
  moveToTrash,
  renameResource,
  togglePin,
} from '@muminbook/web/files/resources';
export const isMyFilesEmpty = () =>
  API.get<boolean>('/resources/is-my-files-empty');
export const isTrashEmpty = () => API.get<boolean>('/resources/is-trash-empty');
export const getTrash = () => API.get<Resource[]>('/resources/trash');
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
