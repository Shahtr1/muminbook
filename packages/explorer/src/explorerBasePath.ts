import { createContext } from 'react';

export const ExplorerBasePath = createContext('/library');

export function trimTrailingSlashes(path: string) {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') {
    end--;
  }
  return path.slice(0, end);
}
