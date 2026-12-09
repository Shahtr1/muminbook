import type { QuranDivisionSelection } from '@/features/reading/types';
import type { ReactNode } from 'react';

export interface SuhufPresentation {
  renderHeader?: (controls: ReactNode) => ReactNode;
  workspaceHeight?: string;
}

export type Direction = 'left' | 'right';

export interface SuhufPanel {
  source?: string;
  fileType: 'reading' | 'user' | 'none';
  scrollPosition?: number;
  active: boolean;
  direction: Direction;
  division?: QuranDivisionSelection;
}

export interface SuhufLayout {
  leftTab?: string;
  isLeftTabOpen?: boolean;
  bottomTab?: string;
  isBottomTabOpen?: boolean;
  isSplit?: boolean;
  splitRatio?: number[];
  reading?: { direction: Direction; sidebar: string; sidebarOpen?: boolean }[];
}

export interface SuhufConfig {
  layout?: SuhufLayout;
  panels?: SuhufPanel[];
}

export interface Suhuf {
  _id: string;
  title: string;
  config?: SuhufConfig;
}

export interface WorkspaceWindow {
  _id: string;
  type: string;
  typeId: { _id: string; title?: string };
}
