import { useEffect } from 'react';
import {
  generatePath,
  matchPath,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  getPreviousNonWindowPath,
  updateNavigationPath,
} from '@/app/navigation/updateNavigationPath';
import type { WindowApp, WindowTab } from '../types';
import { useDeleteWindow } from './useDeleteWindow';
import { useWindows } from './useWindows';

export function useWindowNavigation(
  windowApps: Partial<Record<string, WindowApp>>
) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { windows } = useWindows();
  const { mutate: deleteWindow } = useDeleteWindow();

  // A direct link can match a window route before the saved tabs load.
  const isWindowRoute = Object.values(windowApps).some(
    (app) => app && matchPath(app.route, pathname)
  );

  const tabs: WindowTab[] = (windows ?? []).flatMap(({ _id, type, typeId }) => {
    const app = windowApps[type];
    if (!app || !typeId) return [];

    return [
      {
        id: _id,
        title: typeId.title,
        path: generatePath(app.route, { id: typeId._id }),
        rename: (title) => app.rename(typeId._id, title),
        contentQueryKey: app.contentQueryKey(typeId._id),
      },
    ];
  });
  const activeWindowId = tabs.find((tab) => tab.path === pathname)?.id;

  useEffect(() => {
    updateNavigationPath(pathname, isWindowRoute);
  }, [isWindowRoute, pathname]);

  const openWindow = (tab: WindowTab) => navigate(tab.path);
  const minimizeWindow = () => navigate(getPreviousNonWindowPath());

  const closeWindow = (id: string) => {
    const tab = tabs.find((candidate) => candidate.id === id);
    if (!tab) return;

    if (tab.id === activeWindowId) {
      const nextTab = tabs.find((candidate) => candidate.id !== id);
      if (nextTab) navigate(nextTab.path);
      else navigate('/', { replace: true });
    }

    deleteWindow({ id, contentQueryKey: tab.contentQueryKey });
  };

  const closeActiveWindow = () => {
    if (activeWindowId !== undefined) closeWindow(activeWindowId);
  };

  return {
    tabs,
    activeWindowId,
    isWindowRoute,
    openWindow,
    minimizeWindow,
    closeWindow,
    closeActiveWindow,
  };
}
