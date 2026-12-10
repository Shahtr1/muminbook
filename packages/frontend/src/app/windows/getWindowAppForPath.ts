import { matchPath } from 'react-router-dom';
import type { WindowApp } from './types';

export function getWindowAppForPath(
  windowApps: Partial<Record<string, WindowApp>>,
  pathname: string
) {
  return Object.values(windowApps).find(
    (app) => app && matchPath(app.route, pathname)
  );
}
