import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getWindowAppForPath } from '../getWindowAppForPath';
import type { WindowApp } from '../types';

/** Present the requested window while its first screen loads. */
export function usePresentedWindowLocation(
  windowApps: Partial<Record<string, WindowApp>>
) {
  const location = useLocation();
  const { pathname } = location;
  const app = getWindowAppForPath(windowApps, pathname);
  const prepare = app?.prepare;
  const [entry, setEntry] = useState({
    pathname,
    animateWindow: false,
    preparing: Boolean(prepare),
  });
  if (entry.pathname !== pathname) {
    setEntry({
      pathname,
      animateWindow: Boolean(app),
      preparing: Boolean(prepare),
    });
  }

  useEffect(() => {
    if (!prepare) return;
    let current = true;
    const finish = () => {
      if (current) {
        setEntry((entry) =>
          entry.pathname === pathname ? { ...entry, preparing: false } : entry
        );
      }
    };
    void prepare(pathname).then(finish, finish);
    return () => {
      current = false;
    };
  }, [prepare, pathname]);

  return {
    location,
    animateWindow: entry.animateWindow,
    preparingPath: entry.preparing ? pathname : undefined,
  };
}
