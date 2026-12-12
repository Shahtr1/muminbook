import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import type { QuranDivisionType } from '@muminbook/core';
import type { ReactNode } from 'react';

export interface SuhufPresentation {
  renderHeader?: (controls: ReactNode) => ReactNode;
  workspaceHeight?: string;
  onOpenNewSuhuf?: () => void;
  onSuhufRenamed?: () => void;
  onFocusModeChange?: (focused: boolean) => void;
}

export type Direction = 'left' | 'right';
export type WorkspaceFocusMode = 'reader' | 'bottom' | null;

export interface SuhufTab {
  id: string;
  fileType: 'reading' | 'user';
  source?: string;
  name?: string;
  division?: QuranDivisionSelection;
  divisionFilter?: QuranDivisionType;
  scrollPosition?: number;
}

export interface SuhufPanel {
  source?: string;
  fileType: 'reading' | 'user' | 'none';
  scrollPosition?: number;
  active: boolean;
  direction: Direction;
  division?: QuranDivisionSelection;
  divisionFilter?: QuranDivisionType;
  tabs?: SuhufTab[];
  activeTabId?: string | null;
}

export interface SuhufLayout {
  leftTab?: string;
  isLeftTabOpen?: boolean;
  bottomTab?: string;
  isBottomTabOpen?: boolean;
  isSplit?: boolean;
  splitRatio?: number[];
  mobileSplitRatio?: number[];
  sidebarWidth?: number;
  bottomPanelSize?: number;
  showReadingToolbars?: boolean;
  fileTabs?: { id: string; name: string }[];
  activeFileTab?: string | null;
  reading?: {
    direction: Direction;
    sidebar: string;
    sidebarOpen?: boolean;
    sidebarWidth?: number;
  }[];
}

export interface SuhufPosition {
  id: string;
  uuid?: number;
  word?: number;
  offset: number;
}

export interface SuhufConfig {
  layout?: SuhufLayout;
  panels?: SuhufPanel[];
  positions?: Record<string, SuhufPosition>;
}

export interface Suhuf {
  _id: string;
  title: string;
  config?: SuhufConfig;
}
