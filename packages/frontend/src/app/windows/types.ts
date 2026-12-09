import type { QueryKey } from '@tanstack/react-query';
import type { ComponentType, Ref } from 'react';
import type { SystemStyleObject } from '@chakra-ui/react';
import type { IconProps } from '@/ui/icons/SVG';
import type { WindowAppearance } from '@/ui/theme/WindowAppearanceContext';

export interface WorkspaceWindow {
  _id: string;
  type: string;
  typeId: { _id: string; title?: string } | null;
}

export interface WindowAppIdentity {
  name: string;
  icon: ComponentType<Pick<IconProps, 'dimensions'>>;
  accent?: { light: string; dark: string };
}

export interface WindowHeaderProps {
  title: string;
  contentRef: Ref<HTMLDivElement>;
  onMinimize: () => void;
  onClose: () => void;
}

export type WindowTabActionName = 'rename' | 'save' | 'cancel' | 'delete';

export interface WindowTabActionAppearance {
  icon?: ComponentType<{ size?: number }>;
  iconSize?: number;
  label?: string;
  tooltip?: string;
  styles?: SystemStyleObject;
}

export interface WindowTabAppearance {
  styles?: SystemStyleObject;
  activeStyles?: SystemStyleObject;
  tooltipStyles?: SystemStyleObject;
  closeDialogStyles?: SystemStyleObject;
  showDeleteOnActiveTab?: boolean;
  actions?: Partial<Record<WindowTabActionName, WindowTabActionAppearance>>;
}

export interface WindowApp {
  identity: WindowAppIdentity;
  appearance?: WindowAppearance;
  header?: ComponentType<WindowHeaderProps> | null;
  /** Appearance for every tab while this app is in the foreground. */
  tabAppearance?: WindowTabAppearance;
  /** The active app can replace the shared bar or customize its height and styles. */
  tabBar?: ComponentType<WindowTabBarProps>;
  tabBarHeight?: string;
  tabBarStyles?: SystemStyleObject;
  route: string;
  /** Prepare the first screen before this window takes over the shell. */
  prepare?: (pathname: string) => Promise<void>;
  contentQueryKey: (id: string) => QueryKey;
  rename: (id: string, title: string) => void;
}

export interface WindowTab {
  id: string;
  identity: WindowAppIdentity;
  title?: string;
  path: string;
  rename: (title: string) => void;
  delete: () => void;
}

export interface WindowTabBarProps {
  tabs: WindowTab[];
  styles?: SystemStyleObject;
  tabAppearance?: WindowTabAppearance;
  accent?: WindowAppIdentity['accent'];
  activeWindowId?: string;
  onOpen: (tab: WindowTab) => void;
  onClose: (id: string) => void;
}
