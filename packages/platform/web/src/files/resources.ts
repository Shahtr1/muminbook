import API from '../transport';
import type { Resource } from './types';

export const getResources = (path = 'my-files') =>
  API.get<Resource[]>(`/resources?path=${path}`);

export const getFileDetails = (id: string, signal: AbortSignal) =>
  API.get<Pick<Resource, 'fileUrl' | 'contentType' | 'path'>>(
    `/resources/${encodeURIComponent(id)}`,
    { signal }
  );
