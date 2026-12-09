export function getPageTitleFromPath(pathname: unknown) {
  const path = String(pathname ?? '');
  const firstSegment = path.split('/').find(Boolean) ?? 'home';
  return firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1);
}
