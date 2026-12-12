import type { BookCatalogEntry, ReadingPage, ReadingParams } from '../types';
import API from '../../transport';

export const getBooks = () => API.get<BookCatalogEntry[]>(`/books`);
export const getReading = (
  fileId: string,
  params: ReadingParams,
  signal?: AbortSignal
) =>
  API.get<ReadingPage>(`/books/${fileId}`, {
    params,
    ...(signal && { signal }),
  });
