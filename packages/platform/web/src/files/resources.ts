import API from '../transport';
import type { Resource, ResourceInput } from './types';

export const getResources = (path = 'my-files') =>
  API.get<Resource[]>(`/resources?path=${path}`);

export const getFileDetails = (id: string, signal: AbortSignal) =>
  API.get<Pick<Resource, 'fileUrl' | 'contentType' | 'path'>>(
    `/resources/${encodeURIComponent(id)}`,
    { signal }
  );

export const createResource = (data: ResourceInput) =>
  API.post<Resource>('/resources', data);

export const renameResource = (data: { id: string; name: string }) =>
  API.patch(`/resources/${encodeURIComponent(data.id)}/rename`, data);

export const copyResource = (data: { id: string; destinationPath: string }) =>
  API.post(`/resources/${encodeURIComponent(data.id)}/copy`, data);

export const moveResource = (data: { id: string; destinationPath: string }) =>
  API.patch(`/resources/${encodeURIComponent(data.id)}/move`, data);

export const moveToTrash = (id: string) =>
  API.patch(`/resources/${encodeURIComponent(id)}/trash`);

export const togglePin = (id: string) =>
  API.patch(`/resources/${encodeURIComponent(id)}/toggle-pin`);
