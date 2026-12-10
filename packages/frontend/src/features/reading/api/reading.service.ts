import type {
  Reading,
  ReadingPage,
  ReadingParams,
} from '@/features/reading/types';
import API from '@/lib/api/apiClient';

export const getReadings = () => API.get<Reading[]>(`/readings`);
export const getReading = (
  fileId: string,
  params: ReadingParams,
  signal?: AbortSignal
) =>
  API.get<ReadingPage>(`/readings/${fileId}`, {
    params,
    ...(signal && { signal }),
  });
