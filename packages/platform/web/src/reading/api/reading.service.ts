import type { Reading, ReadingPage, ReadingParams } from '../types';
import API from '../../transport';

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
