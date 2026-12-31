import type { QueryKey } from '@tanstack/react-query';
import type { AnalyticsApp } from '@muminbook/core';
import type { ComponentType, ReactNode, Ref } from 'react';
import type { SystemStyleObject } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import type { WindowAppearance } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import type { WindowTabAppearance } from '@muminbook/web/ui/theme/WindowTabAppearance';
import type { PlaybackTransportProps } from '@muminbook/web/ui/PlaybackControls';

export interface WindowTabPlaybackState extends PlaybackTransportProps {
  title: string;
  detail?: string;
  seekControl?: ReactNode;
}

export type WindowTabPlaybackSource = ComponentType<{
  sessionId: string;
  children: (playback?: WindowTabPlaybackState) => ReactNode;
}>;

export interface WorkspaceWindow {
  _id: string;
  type: string;
  typeId: { _id: string; title?: string } | null;
}

export interface WindowAppIdentity {
  name: string;
  icon: ComponentType<Pick<IconProps, 'dimensions'>>;
  /** Optional glyph that inherits the foreground tab bar's color. */
  tabIcon?: ComponentType<Pick<IconProps, 'dimensions'>>;
  accent?: { light: string; dark: string };
}

export interface WindowHeaderProps {
  title: string;
  contentRef: Ref<HTMLDivElement>;
  endActionsRef?: Ref<HTMLDivElement>;
  onMinimize: () => void;
  onClose: () => void;
  isWindowBusy?: boolean;
}

export interface WindowOutletContext {
  headerSlot: HTMLDivElement | null;
  headerEndActionsSlot?: HTMLDivElement | null;
  tabBarActionsSlot: HTMLDivElement | null;
  setWindowChromeHidden: (hidden: boolean) => void;
}

export type {
  WindowTabActionName,
  WindowTabActionAppearance,
  WindowTabAppearance,
} from '@muminbook/web/ui/theme/WindowTabAppearance';

interface WindowRegistration {
  identity: WindowAppIdentity;
  analyticsApp?: AnalyticsApp;
  appearance?: WindowAppearance;
  header?: ComponentType<WindowHeaderProps> | null;
  /** Appearance for every tab while this app is in the foreground. */
  tabAppearance?: WindowTabAppearance;
  /** Match an app's reported audio session to its singleton or content tab. */
  audioSessionId?: (contentId?: string) => string | undefined;
  playbackSource?: WindowTabPlaybackSource;
  /** The active app can replace the shared bar or customize its height and styles. */
  tabBar?: ComponentType<WindowTabBarProps>;
  tabBarHeight?: string;
  tabBarStyles?: SystemStyleObject;
  route: string;
  /** Keep the shared tab pending while the window loads its first screen. */
  prepare?: (pathname: string) => Promise<void>;
  renamingIds?: readonly (string | undefined)[];
  creatingTitle?: string;
  /** Whether the server has confirmed this app's saved window state. */
  stateLoaded?: boolean;
  instanceId?: string;
}

export type WindowApp = WindowRegistration &
  (
    | {
        singleton: {
          open: boolean;
          path: string;
          close: () => void | Promise<unknown>;
          clearPlaybackOnClose?: boolean;
        };
      }
    | {
        singleton?: undefined;
        contentQueryKey: (id: string) => QueryKey;
        onDeleted?: (id: string) => void;
        rename: (id: string, title: string) => void | Promise<unknown>;
      }
  );

export type WindowAppRegistry = Readonly<Partial<Record<string, WindowApp>>>;

export interface WindowTab {
  id: string;
  identity: WindowAppIdentity;
  title?: string;
  path: string;
  audioPlaying?: boolean;
  audio?: { sessionId: string; Source: WindowTabPlaybackSource };
  rename?: (title: string) => void;
  local?: boolean;
  delete: () => void | Promise<unknown>;
  pending?: 'opening' | 'closing' | 'renaming';
}

export interface WindowTabBarProps {
  tabs: WindowTab[];
  endActions?: ReactNode;
  closeConfirmationOpen?: boolean;
  styles?: SystemStyleObject;
  tabAppearance?: WindowTabAppearance;
  accent?: WindowAppIdentity['accent'];
  activeWindowId?: string;
  onOpen: (tab: WindowTab) => void;
  onClose: (id: string) => void;
}
