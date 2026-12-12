import { queryOptions, useQuery } from '@tanstack/react-query';
import { getBooks } from '../api/reading.service';

export const bookCatalogOptions = queryOptions({
  queryKey: ['books'],
  queryFn: getBooks,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retry: false,
  staleTime: Infinity,
});

export const useBooks = () => {
  const { data = [], ...rest } = useQuery(bookCatalogOptions);
  return { books: data, ...rest };
};
