import API from '../transport';
import type { NativeDocument } from '@muminbook/core';
import type { Resource, ResourceInput } from './types';

export const getResources = (path = 'my-files') =>
  API.get<Resource[]>(`/resources?path=${path}`);

export const getFileDetails = (id: string, signal: AbortSignal) =>
  API.get<Pick<Resource, 'fileUrl' | 'contentType' | 'path' | 'fileFormat'>>(
    `/resources/${encodeURIComponent(id)}`,
    { signal }
  );

export const createResource = (
  data: ResourceInput & { initialText?: string }
) => API.post<Resource>('/resources', data);

export const getDocument = (id: string, signal?: AbortSignal) =>
  API.get<NativeDocument>(`/resources/${encodeURIComponent(id)}/content`, {
    signal,
  });

export const saveDocument = (id: string, draft: NativeDocument) =>
  API.patch<NativeDocument>(
    `/resources/${encodeURIComponent(id)}/content`,
    draft
  );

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
