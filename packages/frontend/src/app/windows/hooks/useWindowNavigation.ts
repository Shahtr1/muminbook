import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { maxWindowTabs } from '@muminbook/core';
import {
  generatePath,
  parsePath,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  getPreviousNonWindowPath,
  updateNavigationPath,
} from '@/app/navigation/updateNavigationPath';
import { useWindowAudioActivity } from '@muminbook/web/ui/windows/hooks/useWindowAudioActivity';
import type { WindowApp, WindowAppRegistry, WindowTab } from '../types';
import { getWindowAppForPath } from '../getWindowAppForPath';
import { useDeleteWindow } from './useDeleteWindow';
import { useWindows } from './useWindows';

type TabMutation = 'closing' | 'renaming';

export function useWindowNavigation(
  windowApps: WindowAppRegistry,
  preparingPath?: string,
  clearPlayback?: (sessionId: string) => void
) {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const windowQuery = useWindows();
  const { windows } = windowQuery;
  const toast = useXToast();
  const knownWindows = useRef(
    new Map<
      string,
      { path: string; sessionId?: string; title: string; instanceId?: string }
    >()
  );
  const audioActivity = useWindowAudioActivity();
  const { mutateAsync: deleteWindow } = useDeleteWindow();
  const [isOpening, startOpening] = useTransition();
  const [openingId, setOpeningId] = useState<string>();
  const tabMutations = useRef(new Map<string, TabMutation>());
  const locallyClosedWindows = useRef(new Set<string>());
  const [pendingMutations, setPendingMutations] = useState<
    ReadonlyMap<string, TabMutation>
  >(() => new Map());

  const runTabMutation = async (
    id: string,
    action: TabMutation,
    mutate: () => void | Promise<unknown>
  ) => {
    if (tabMutations.current.has(id)) return;
    tabMutations.current.set(id, action);
    setPendingMutations(new Map(tabMutations.current));
    try {
      await mutate();
    } catch {
      // The mutation reports the error through its existing toast.
    } finally {
      tabMutations.current.delete(id);
      setPendingMutations(new Map(tabMutations.current));
    }
  };

  const windowApp = getWindowAppForPath(windowApps, pathname);
  const isWindowRoute = Boolean(windowApp);
  useEffect(() => {
    const confirmed = new Map<
      string,
      { path: string; sessionId?: string; title: string; instanceId?: string }
    >();
    if (windowQuery.isSuccess) {
      for (const item of windows) {
        const app = windowApps[item.type];
        if (
          !app ||
          app.singleton ||
          !item.typeId ||
          locallyClosedWindows.current.has(item._id)
        )
          continue;
        confirmed.set(item._id, {
          path: generatePath(app.route, { id: item.typeId._id }),
          sessionId: app.audioSessionId?.(item.typeId._id),
          title: item.typeId.title ?? app.identity.name,
        });
      }
    } else {
      for (const [key, value] of knownWindows.current)
        if (!key.startsWith('singleton:')) confirmed.set(key, value);
    }
    for (const app of Object.values(windowApps)) {
      if (!app?.singleton) continue;
      const key = `singleton:${app.route}`;
      if (app.stateLoaded && app.singleton.open)
        confirmed.set(key, {
          path: app.singleton.path,
          sessionId: app.audioSessionId?.(),
          title: app.identity.name,
          instanceId: app.instanceId,
        });
      else if (!app.stateLoaded && knownWindows.current.has(key))
        confirmed.set(key, knownWindows.current.get(key)!);
    }
    for (const [key, previous] of knownWindows.current) {
      const current = confirmed.get(key);
      if (
        (current &&
          (current.instanceId === previous.instanceId ||
            (key.startsWith('singleton:') &&
              previous.instanceId === undefined))) ||
        tabMutations.current.has(key.replace(/^singleton:/, ''))
      )
        continue;
      if (previous.sessionId) clearPlayback?.(previous.sessionId);
      if (pathname === parsePath(previous.path).pathname) {
        toast.success(`${previous.title} was closed.`);
        navigate(getPreviousNonWindowPath(), { replace: true });
      }
    }
    knownWindows.current = confirmed;
  }, [
    windows,
    windowQuery.isSuccess,
    windowApps,
    pathname,
    navigate,
    clearPlayback,
    toast,
  ]);
  const windowAudio = (app: WindowApp, contentId?: string) => {
    const sessionId = app.audioSessionId?.(contentId);
    if (!sessionId) return {};
    return {
      audioPlaying: audioActivity.has(sessionId),
      audio: app.playbackSource
        ? { sessionId, Source: app.playbackSource }
        : undefined,
    };
  };
  const isTabOpening = (id: string, path: string) =>
    (isOpening && openingId === id) ||
    (preparingPath !== undefined && preparingPath === parsePath(path).pathname);
  const tabs: WindowTab[] = (windows ?? []).flatMap(({ _id, type, typeId }) => {
    const app = windowApps[type];
    if (
      !app ||
      app.singleton ||
      !typeId ||
      locallyClosedWindows.current.has(_id)
    )
      return [];

    const contentQueryKey = app.contentQueryKey(typeId._id);
    const path = generatePath(app.route, { id: typeId._id });
    const pending =
      pendingMutations.get(_id) ??
      (app.renamingIds?.includes(typeId._id)
        ? 'renaming'
        : isTabOpening(_id, path)
          ? 'opening'
          : undefined);
    return [
      {
        id: _id,
        title: typeId.title,
        identity: app.identity,
        path,
        ...windowAudio(app, typeId._id),
        pending,
        rename: (title) => {
          if (!pending)
            void runTabMutation(_id, 'renaming', () =>
              app.rename(typeId._id, title)
            );
        },
        delete: async () => {
          await deleteWindow({ id: _id, contentQueryKey });
          app.onDeleted?.(typeId._id);
          // A list refresh from an overlapping close can still include this ID.
          locallyClosedWindows.current.add(_id);
          knownWindows.current.delete(_id);
          const sessionId = app.audioSessionId?.(typeId._id);
          if (sessionId) clearPlayback?.(sessionId);
        },
      },
    ];
  });
  for (const app of Object.values(windowApps)) {
    if (
      !app?.singleton ||
      (!app.singleton.open &&
        (windowApp !== app || tabs.length >= maxWindowTabs))
    )
      continue;
    const { singleton } = app;
    tabs.push({
      id: app.route,
      path: app.singleton.path,
      local: true,
      identity: app.identity,
      ...windowAudio(app),
      delete: async () => {
        await singleton.close();
        const sessionId = app.audioSessionId?.();
        if (singleton.clearPlaybackOnClose && sessionId)
          clearPlayback?.(sessionId);
      },
      pending:
        pendingMutations.get(app.route) ??
        (isTabOpening(app.route, app.singleton.path) ? 'opening' : undefined),
    });
  }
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
  const activeWindow = tabs.find((tab) =>
    tab.local ? tab.id === windowApp?.route : tab.path === pathname
  );
  const activeWindowId = activeWindow?.id;

  useLayoutEffect(() => {
    updateNavigationPath(pathname + search + hash, isWindowRoute);
  }, [hash, isWindowRoute, pathname, search]);

  const openWindow = (tab: WindowTab) => {
    if (
      tab.pending ||
      tab.id === activeWindowId ||
      tabMutations.current.has(tab.id)
    )
      return;
    // Paint the clicked tab before React renders the destination window.
    setOpeningId(tab.id);
    startOpening(() => navigate(tab.path));
  };
  const leaveActiveWindow = () =>
    navigate(getPreviousNonWindowPath(), { replace: true });

  const minimizeWindow = () => {
    if (isWindowRoute) leaveActiveWindow();
  };

  const closeWindow = (id: string, onLeave = leaveActiveWindow) => {
    const tab = tabs.find((candidate) => candidate.id === id);
    if (!tab || tab.pending) return;

    void runTabMutation(id, 'closing', () => {
      if (tab.id === activeWindowId) onLeave();
      return tab.delete();
    });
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
