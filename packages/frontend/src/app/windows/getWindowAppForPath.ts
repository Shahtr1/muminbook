import { matchPath } from 'react-router-dom';
import type { WindowAppRegistry } from './types';

export function getWindowAppForPath(
  windowApps: WindowAppRegistry,
  pathname: string
) {
  return Object.values(windowApps).find(
    (app) => app && matchPath(app.route, pathname)
  );
}
