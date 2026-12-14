import { useLayoutEffect } from 'react';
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
  windowApps: Partial<Record<string, WindowApp>>,
  preparingPath?: string
) {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const { windows } = useWindows();
  const { mutate: deleteWindow, closingIds } = useDeleteWindow();

  const windowApp = getWindowAppForPath(windowApps, pathname);
  const isWindowRoute = Boolean(windowApp);
  const tabs: WindowTab[] = (windows ?? []).flatMap(({ _id, type, typeId }) => {
    const app = windowApps[type];
    if (!app || !typeId) return [];

    const contentQueryKey = app.contentQueryKey(typeId._id);
    const path = generatePath(app.route, { id: typeId._id });
    const pending = closingIds.includes(_id)
      ? 'closing'
      : app.renamingIds?.includes(typeId._id)
        ? 'renaming'
        : preparingPath === path
          ? 'opening'
          : undefined;
    return [
      {
        id: _id,
        title: typeId.title,
        identity: app.identity,
        path,
        pending,
        rename: (title) => {
          if (!pending) app.rename(typeId._id, title);
        },
        delete: () => deleteWindow({ id: _id, contentQueryKey }),
      },
    ];
  });
  for (const [type, app] of Object.entries(windowApps)) {
    if (!app?.creatingTitle) continue;
    tabs.push({
      id: 'creating-' + type,
      title: app.creatingTitle,
      identity: app.identity,
      path: '',
      pending: 'opening',
      rename: () => {},
      delete: () => {},
    });
  }
  const activeWindow = tabs.find((tab) => tab.path === pathname);
  const activeWindowId = activeWindow?.id;

  useLayoutEffect(() => {
    updateNavigationPath(pathname + search + hash, isWindowRoute);
  }, [hash, isWindowRoute, pathname, search]);

  const openWindow = (tab: WindowTab) => {
    if (!tab.pending && tab.path !== pathname) navigate(tab.path);
  };
  const leaveActiveWindow = () =>
    navigate(getPreviousNonWindowPath(), { replace: true });

  const minimizeWindow = () => {
    if (isWindowRoute) leaveActiveWindow();
  };

  const closeWindow = (id: string, onLeave = leaveActiveWindow) => {
    const tab = tabs.find((candidate) => candidate.id === id);
    if (!tab || tab.pending) return;

    if (tab.id === activeWindowId) onLeave();

    tab.delete();
  };

  const closeActiveWindow = () => {
    if (activeWindowId !== undefined) closeWindow(activeWindowId);
  };

  return {
    tabs,
    activeWindowId,
    isActiveWindowBusy: Boolean(activeWindow?.pending),
    windowApp,
    windowTitle: activeWindow?.title?.trim() || windowApp?.identity.name || '',
    isWindowRoute,
    openWindow,
    minimizeWindow,
    closeWindow,
    closeActiveWindow,
  };
}
