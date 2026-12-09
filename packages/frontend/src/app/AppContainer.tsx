import spacings from '@/ui/theme/spacings';
import { Flex } from '@chakra-ui/react';
import {
  generatePath,
  matchPath,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { Navbar } from '@/app/navigation/Navbar';
import { useQueryClient } from '@tanstack/react-query';
import { WindowNavbar } from '@/app/navigation/WindowNavbar';
import { WindowManager } from './windows/WindowManager';
import { useWindows } from './windows/hooks/useWindows';
import { useDeleteWindow } from './windows/hooks/useDeleteWindow';
import type { WindowApp, WindowTab } from './windows/types';
import { useEffect, useState } from 'react';
import {
  getPreviousNonWindowPath,
  updateNavigationPath,
} from '@/app/navigation/updateNavigationPath';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const AppContainer = ({
  windowApps,
}: {
  windowApps: Partial<Record<string, WindowApp>>;
}) => {
  const { surface } = useSemanticColors();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const { windows } = useWindows();
  const { mutate: deleteWindow } = useDeleteWindow();
  const windowBgColor = surface.base;
  const isWindowRoute = Object.values(windowApps).some(
    (app) => app && matchPath(app.route, location.pathname)
  );
  const [windowHeaderSlot, setWindowHeaderSlot] =
    useState<HTMLDivElement | null>(null);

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
  const activeTab = tabs.find((tab) => tab.path === location.pathname);
  const bottomBarHeight = tabs.length
    ? spacings.sizes['win-manager-height']
    : '0px';

  useEffect(() => {
    updateNavigationPath(location.pathname, isWindowRoute);
  }, [isWindowRoute, location.pathname]);

  useEffect(() => {
    queryClient.setQueryData(['windowMode'], isWindowRoute);
  }, [isWindowRoute, queryClient]);

  const closeWindow = (id: string) => {
    const tab = tabs.find((candidate) => candidate.id === id);
    if (!tab) return;

    if (tab.id === activeTab?.id) {
      const nextTab = tabs.find((candidate) => candidate.id !== id);
      if (nextTab) navigate(nextTab.path);
      else navigate('/', { replace: true });
    }

    deleteWindow({ id, contentQueryKey: tab.contentQueryKey });
  };

  return (
    <Flex
      direction="column"
      minH="100dvh"
      h="100dvh"
      overflow="hidden"
      css={{ '--app-bottom-bar-height': bottomBarHeight }}
      backgroundColor={isWindowRoute ? windowBgColor : 'unset'}
    >
      <Flex
        direction="column"
        minH="calc(100dvh - var(--app-bottom-bar-height))"
        h="calc(100dvh - var(--app-bottom-bar-height))"
        overflow="auto"
        pt={isWindowRoute ? undefined : 'navbar-height'}
      >
        {isWindowRoute ? (
          <WindowNavbar
            contentRef={setWindowHeaderSlot}
            onClose={() => {
              if (activeTab) closeWindow(activeTab.id);
            }}
            onMinimize={() => navigate(getPreviousNonWindowPath())}
          />
        ) : (
          <Navbar />
        )}
        <Flex flex="1">
          <Outlet context={windowHeaderSlot} />
        </Flex>
      </Flex>

      <WindowManager
        tabs={tabs}
        activeWindowId={activeTab?.id}
        onOpen={(tab) => navigate(tab.path)}
        onClose={closeWindow}
      />
    </Flex>
  );
};
