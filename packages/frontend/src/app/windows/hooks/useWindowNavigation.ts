import { useLayoutEffect, useRef } from 'react';
import { generatePath, useLocation, useNavigate } from 'react-router-dom';
import {
  getPreviousNonWindowPath,
  updateNavigationPath,
} from '@/app/navigation/updateNavigationPath';
import type { WindowApp, WindowTab } from '../types';
import { getWindowAppForPath } from '../getWindowAppForPath';
import { useDeleteWindow } from './useDeleteWindow';
import { useWindows } from './useWindows';

export function useWindowNavigation(
  windowApps: Partial<Record<string, WindowApp>>
) {
  const { pathname, search, hash } = useLocation();
  const windowStack = useRef(new Map<string, string>());
  const navigate = useNavigate();
  const { windows } = useWindows();
  const { mutate: deleteWindow } = useDeleteWindow();

  // A direct link can match a window route before the saved tabs load.
  const windowApp = getWindowAppForPath(windowApps, pathname);
  const isWindowRoute = Boolean(windowApp);

  const tabs: WindowTab[] = (windows ?? []).flatMap(({ _id, type, typeId }) => {
    const app = windowApps[type];
    if (!app || !typeId) return [];

    const contentQueryKey = app.contentQueryKey(typeId._id);
    return [
      {
        id: _id,
        title: typeId.title,
        identity: app.identity,
        path: generatePath(app.route, { id: typeId._id }),
        rename: (title) => app.rename(typeId._id, title),
        delete: () => deleteWindow({ id: _id, contentQueryKey }),
      },
    ];
  });
  const activeWindow = tabs.find((tab) => tab.path === pathname);
  const activeWindowId = activeWindow?.id;

  useLayoutEffect(() => {
    const destination = pathname + search + hash;
    if (isWindowRoute) {
      windowStack.current.delete(pathname);
      windowStack.current.set(pathname, destination);
    }
    updateNavigationPath(destination, isWindowRoute);
  }, [hash, isWindowRoute, pathname, search]);

  const openWindow = (tab: WindowTab) => navigate(tab.path);
  const leaveActiveWindow = () => {
    windowStack.current.delete(pathname);
    const nextWindow = [...windowStack.current]
      .reverse()
      .find(([path]) => tabs.some((tab) => tab.path === path));
    navigate(nextWindow?.[1] ?? getPreviousNonWindowPath(), { replace: true });
  };

  const minimizeWindow = () => {
    if (isWindowRoute) leaveActiveWindow();
  };

  const closeWindow = (id: string) => {
    const tab = tabs.find((candidate) => candidate.id === id);
    if (!tab) return;

    if (tab.id === activeWindowId) leaveActiveWindow();
    else windowStack.current.delete(tab.path);

    tab.delete();
  };

  const closeActiveWindow = () => {
    if (activeWindowId !== undefined) closeWindow(activeWindowId);
  };

  return {
    tabs,
    activeWindowId,
    windowApp,
    windowTitle: activeWindow?.title?.trim() || windowApp?.identity.name || '',
    isWindowRoute,
    openWindow,
    minimizeWindow,
    closeWindow,
    closeActiveWindow,
  };
}
