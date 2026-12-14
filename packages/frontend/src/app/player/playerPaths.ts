export const playerRoute = '/sada';
export const legacyPlayerRoute = '/player';

export function playerWindowPath(view?: 'browse' | 'now-playing') {
  return view === 'now-playing'
    ? `${playerRoute}?view=now-playing`
    : playerRoute;
}
