export function getLibraryResourcePath(pathname: string) {
  return pathname.replace(/^\/library\//i, '').replace(/\/+$/, '');
}
