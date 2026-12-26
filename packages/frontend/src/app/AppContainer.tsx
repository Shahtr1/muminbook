import spacings from '@muminbook/web/ui/theme/spacings';
import { runAfterInterruption } from '@muminbook/web/navigation/interruptionGuard';
import { Flex } from '@chakra-ui/react';
import { Outlet } from 'react-router-dom';
import type { AnalyticsApp } from '@muminbook/core';
import { useUpdatePlaybackSessions } from '@muminbook/sada';
import useAuth from '@/features/auth/useAuth';
import { Navbar } from '@/app/navigation/Navbar';
import { WindowNavbar } from '@/app/navigation/WindowNavbar';
import { WindowTabBar } from './windows/WindowTabBar';
import { WindowCloseConfirmation } from './windows/WindowCloseConfirmation';
import { useWindowNavigation } from './windows/hooks/useWindowNavigation';
import { useAppUsage } from './windows/hooks/useAppUsage';
import {
  useWindowTransition,
  windowEntrance,
} from './windows/hooks/useWindowTransition';
import type { WindowApp, WindowOutletContext } from './windows/types';
import { useState, useSyncExternalStore } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { BackendWaitMessage } from './BackendWaitMessage';
import {
  isWaitingForBackend,
  subscribeToBackend,
} from '@/lib/api/backendConnection';

export const AppContainer = ({
  windowApps,
  animateWindow,
  preparingPath,
  nonWindowAnalyticsApp,
}: {
  windowApps: Partial<Record<string, WindowApp>>;
  animateWindow: boolean;
  preparingPath?: string;
  nonWindowAnalyticsApp?: AnalyticsApp;
}) => {
  const { surface } = useSemanticColors();
  const waitingForBackend = useSyncExternalStore(
    subscribeToBackend,
    isWaitingForBackend
  );
  const updatePlaybackSessions = useUpdatePlaybackSessions();
  const {
    tabs,
    activeWindowId,
    isActiveWindowBusy,
    windowApp,
    windowTitle,
    isWindowRoute,
    openWindow,
    minimizeWindow,
    closeWindow,
  } = useWindowNavigation(windowApps, preparingPath, (sessionId) => {
    updatePlaybackSessions((id) =>
      id === sessionId ? { type: 'reset' } : undefined
    );
  });
  const { user } = useAuth({ enabled: false });
  useAppUsage(user?._id, windowApp?.analyticsApp ?? nonWindowAnalyticsApp);
  const { frameRef, tabBarRef, leaveWindow } = useWindowTransition(
    isWindowRoute && animateWindow
  );
  const closeWindowWithTransition = (id: string) => {
    closeWindow(id, () => leaveWindow('close', minimizeWindow));
  };
  const WindowHeader =
    windowApp?.header === null ? null : (windowApp?.header ?? WindowNavbar);
  const TabBar = windowApp?.tabBar ?? WindowTabBar;

  const [pendingCloseId, setPendingCloseId] = useState<string>();
  const pendingCloseTab = tabs.find((tab) => tab.id === pendingCloseId);
  const [windowHeaderSlot, setWindowHeaderSlot] =
    useState<HTMLDivElement | null>(null);
  const [headerEndActionsSlot, setHeaderEndActionsSlot] =
    useState<HTMLDivElement | null>(null);
  const [tabBarActionsSlot, setTabBarActionsSlot] =
    useState<HTMLDivElement | null>(null);
  const [windowChromeHidden, setWindowChromeHidden] = useState(false);
  const hideChrome = isWindowRoute && windowChromeHidden;
  const outletContext: WindowOutletContext = {
    headerSlot: windowHeaderSlot,
    headerEndActionsSlot,
    tabBarActionsSlot,
    setWindowChromeHidden,
  };

  const bottomBarHeight =
    tabs.length && !hideChrome
      ? (windowApp?.tabBarHeight ?? spacings.sizes['window-tab-bar-height'])
      : '0px';

  return (
    <Flex
      direction="column"
      minH="100dvh"
      h="100dvh"
      overflow="hidden"
      isolation={waitingForBackend ? 'isolate' : undefined}
      css={{
        '--app-bottom-bar-height': bottomBarHeight,
        '--app-page-content-height': `calc(100dvh - ${spacings.sizes['navbar-height']} - var(--app-bottom-bar-height))`,
      }}
      backgroundColor={isWindowRoute ? surface.base : 'unset'}
      data-window-backdrop=""
      _motionSafe={{
        transition: `background-color ${windowEntrance.duration}ms ${windowEntrance.easing}`,
      }}
    >
      <Flex
        ref={frameRef}
        data-window-frame={isWindowRoute ? '' : undefined}
        direction="column"
        minH="calc(100dvh - var(--app-bottom-bar-height))"
        h="calc(100dvh - var(--app-bottom-bar-height))"
        bg={isWindowRoute ? surface.base : undefined}
        overflow="auto"
        pt={isWindowRoute ? undefined : 'navbar-height'}
      >
        {isWindowRoute ? (
          WindowHeader &&
          !hideChrome && (
            <WindowHeader
              title={windowTitle}
              contentRef={setWindowHeaderSlot}
              endActionsRef={setHeaderEndActionsSlot}
              isWindowBusy={isActiveWindowBusy}
              onClose={() =>
                runAfterInterruption(() => setPendingCloseId(activeWindowId))
              }
              onMinimize={() =>
                runAfterInterruption(() =>
                  leaveWindow('minimize', minimizeWindow)
                )
              }
            />
          )
        ) : (
          <Navbar />
        )}
        <BackendWaitMessage connectingInDialog />
        <Flex flex="1" minH={isWindowRoute ? 0 : undefined}>
          <Outlet context={outletContext} />
        </Flex>
      </Flex>

      {tabs.length > 0 && !hideChrome && (
        <Flex
          ref={tabBarRef}
          data-window-tab-bar=""
          h="var(--app-bottom-bar-height)"
          flexShrink={0}
        >
          <TabBar
            tabs={tabs}
            closeConfirmationOpen={Boolean(pendingCloseTab)}
            styles={windowApp?.tabBarStyles}
            tabAppearance={windowApp?.tabAppearance}
            accent={windowApp?.identity.accent}
            activeWindowId={activeWindowId}
            endActions={
              isWindowRoute && (
                <Flex
                  ref={setTabBarActionsSlot}
                  align="center"
                  flexShrink={0}
                />
              )
            }
            onOpen={openWindow}
            onClose={(id) =>
              id === activeWindowId
                ? runAfterInterruption(() => setPendingCloseId(id))
                : setPendingCloseId(id)
            }
          />
        </Flex>
      )}
      <WindowCloseConfirmation
        tab={pendingCloseTab}
        onCancel={() => setPendingCloseId(undefined)}
        onConfirm={closeWindowWithTransition}
      />
    </Flex>
  );
};
