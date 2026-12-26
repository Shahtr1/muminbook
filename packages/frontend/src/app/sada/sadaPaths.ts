export const sadaRoute = '/sada';
export const androidSadaDownloadsPath = '/sada/downloads';

export function sadaWindowPath(view?: 'browse' | 'now-playing') {
  return view === 'now-playing' ? `${sadaRoute}?view=now-playing` : sadaRoute;
}
