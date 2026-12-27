import API from '../transport';
import type { NativeDocument } from '@muminbook/core';
import type { QueryClient } from '@tanstack/react-query';
import type { Resource, ResourceInput } from './types';

export const fileAvailabilityQueryMeta = { dependsOnFileAvailability: true };
export const fileDetailsQueryKey = ['resource-file'] as const;

export const invalidateFileAvailability = (client: QueryClient) =>
  client.invalidateQueries({
    predicate: ({ meta }) => meta?.dependsOnFileAvailability === true,
  });

export const getResources = (path = 'my-files') =>
  API.get<Resource[]>(`/resources?path=${path}`);

export const getFileDetails = (id: string, signal: AbortSignal) =>
  API.get<Pick<Resource, 'path' | 'fileFormat'>>(
    `/resources/${encodeURIComponent(id)}`,
    { signal }
  );

export const createResource = (data: ResourceInput) =>
  API.post<Resource>('/resources', data);

export const getDocument = (id: string, signal?: AbortSignal) =>
  API.get<NativeDocument>(`/resources/${encodeURIComponent(id)}/content`, {
    signal,
  });

export const saveDocument = (id: string, draft: NativeDocument) =>
  API.patch<NativeDocument>(
    `/resources/${encodeURIComponent(id)}/content`,
    draft
  );

export const getDocumentBacklinks = (id: string, signal?: AbortSignal) =>
  API.get<{ id: string; name: string; blockId: string }[]>(
    `/resources/${encodeURIComponent(id)}/backlinks`,
    { signal }
  );

export const renameResource = (data: { id: string; name: string }) =>
  API.patch(`/resources/${encodeURIComponent(data.id)}/rename`, data);

export type ResourceSummary = Pick<
  Resource,
  '_id' | 'name' | 'type' | 'fileFormat'
>;

export type ResourceSearchMatch = ResourceSummary &
  Pick<Resource, 'path' | 'empty'>;

export const searchPersonalResources = (query: string, signal?: AbortSignal) =>
  API.get<{ matches: ResourceSearchMatch[]; hasMore: boolean }>(
    `/resources/search?q=${encodeURIComponent(query)}`,
    { signal }
  );

export const copyResource = ({
  id,
  destinationPath,
}: {
  id: string;
  destinationPath: string;
}) =>
  API.post<{
    message: string;
    copiedResource?: ResourceSummary;
  }>(`/resources/${encodeURIComponent(id)}/copy`, { destinationPath });

export const moveResource = ({
  id,
  destinationPath,
}: {
  id: string;
  destinationPath: string;
}) =>
  API.patch(`/resources/${encodeURIComponent(id)}/move`, { destinationPath });

export const moveToTrash = (id: string) =>
  API.patch(`/resources/${encodeURIComponent(id)}/trash`);

export const togglePin = (id: string) =>
  API.patch(`/resources/${encodeURIComponent(id)}/toggle-pin`);
