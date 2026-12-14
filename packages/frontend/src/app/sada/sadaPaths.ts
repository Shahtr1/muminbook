export const sadaRoute = '/sada';

export function sadaWindowPath(view?: 'browse' | 'now-playing') {
  return view === 'now-playing' ? `${sadaRoute}?view=now-playing` : sadaRoute;
}
