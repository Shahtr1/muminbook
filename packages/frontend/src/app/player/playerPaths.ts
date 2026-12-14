export const playerRoute = '/player';

export function playerWindowPath(view?: 'browse' | 'now-playing') {
  return view === 'now-playing' ? '/player?view=now-playing' : playerRoute;
}
