import type { Reading, ReadingPage, ReadingParams } from '../types';
import API from '../../transport';

export const getReadings = () => API.get<Reading[]>(`/books`);
export const getReading = (
  fileId: string,
  params: ReadingParams,
  signal?: AbortSignal
) =>
  API.get<ReadingPage>(`/books/${fileId}`, {
    params,
    ...(signal && { signal }),
  });
