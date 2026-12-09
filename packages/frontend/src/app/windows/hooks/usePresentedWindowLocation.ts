import { startTransition, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getWindowAppForPath } from '../getWindowAppForPath';
import type { WindowApp } from '../types';

const preparationTimeout = 8_000;

/** Keep showing the current route and its theme until the window can render. */
export function usePresentedWindowLocation(
  windowApps: Partial<Record<string, WindowApp>>
) {
  const requestedLocation = useLocation();
  const [presented, setPresented] = useState({
    location: requestedLocation,
    animateWindow: false,
  });
  const isNewPath = requestedLocation.pathname !== presented.location.pathname;
  const prepare = isNewPath
    ? getWindowAppForPath(windowApps, requestedLocation.pathname)?.prepare
    : undefined;

  if (!prepare && requestedLocation !== presented.location) {
    setPresented({
      location: requestedLocation,
      animateWindow: isNewPath || presented.animateWindow,
    });
  }

  useEffect(() => {
    if (!prepare) return;

    let pending = true;
    const showWindow = (animateWindow: boolean) => {
      if (!pending) return;

      pending = false;
      window.clearTimeout(timeout);
      startTransition(() =>
        setPresented({ location: requestedLocation, animateWindow })
      );
    };

    // A slow or failed request falls back to the app's usual loading/error UI.
    const timeout = window.setTimeout(
      () => showWindow(false),
      preparationTimeout
    );
    void prepare(requestedLocation.pathname).then(
      () => showWindow(true),
      () => showWindow(false)
    );

    return () => {
      pending = false;
      window.clearTimeout(timeout);
    };
  }, [prepare, requestedLocation]);

  return presented;
}
