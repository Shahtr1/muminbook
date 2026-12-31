import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import type {
  DocumentCitation,
  HadithGrade,
  HadithLanguage,
  HadithSection,
  HadithSortOrder,
  QuranDivisionType,
  QuranRecordingSetId,
} from '@muminbook/core';
import type { ReactNode } from 'react';
import type { SuhufRecitationPlayer } from './recitation/SuhufRecitationContext';

export interface SuhufPresentation {
  onOpenExistingSuhuf?: (id: string, fileId: string, name: string) => void;
  renderHeader?: (controls: ReactNode) => ReactNode;
  renderTabBarActions?: (controls: ReactNode) => ReactNode;
  workspaceHeight?: string;
  onOpenNewSuhuf?: () => void;
  onSuhufRenamed?: () => void | Promise<void>;
  onFocusModeChange?: (focused: boolean) => void;
  onQuranReciterChanged?: (recordingSetId: QuranRecordingSetId) => void;
  recitationPlayer?: SuhufRecitationPlayer;
}

export type Direction = 'left' | 'right';
export type MaximizedWorkspaceArea = 'reader' | 'bottom-panel' | null;

export interface SourceLinkRequest {
  kind?: 'book' | 'document';
  file: string;
  direction: Direction;
  text: string;
  finish: (citation?: DocumentCitation) => void;
}

export interface CitationInsertion {
  file: string;
  citation: DocumentCitation;
  placement: 'cursor' | 'end';
  quotation?: string;
}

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
  fileId?: string;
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
  connectionTabs?: ConnectionSource[];
  leftTab?: string;
  isLeftTabOpen?: boolean;
  bottomTab?: string;
  isBottomTabOpen?: boolean;
  isSplit?: boolean;
  splitRatio?: number[];
  mobileSplitRatio?: number[];
  sidebarWidth?: number;
  bottomPanelSize?: number;
  fileTabs?: { id: string; name: string }[];
  activeFileTab?: string | null;
  reading?: {
    direction: Direction;
    sidebar: string;
    sidebarOpen?: boolean;
    sidebarWidth?: number;
  }[];
}

export interface ConnectionSource {
  kind: 'book' | 'file';
  source: string;
  name: string;
}

export type ConnectionTarget =
  | { kind: 'book'; uuid: number }
  | { kind: 'file'; blockId?: string; offset?: number };

export interface SuhufPosition {
  id: string;
  uuid?: number;
  word?: number;
  offset: number;
}

export interface ConnectionHistoryEntry {
  source: ConnectionSource;
  position: SuhufPosition;
  matches?: SuhufPosition[];
  visitedAt?: string;
}

export interface ConnectionHistory {
  entries: ConnectionHistoryEntry[];
  cursor: number;
}

export interface SuhufReadingFileSettings {
  textScale?: number;
  footnotesOpen?: boolean;
  sidebar?: 'list' | 'comments' | 'highlights' | 'bookmarks';
  sidebarOpen?: boolean;
  division?: QuranDivisionSelection;
  divisionFilter?: QuranDivisionType;
  hadith?: HadithReaderSettings;
}

export interface HadithReaderSettings {
  language?: HadithLanguage;
  sidebar?: NonNullable<SuhufReadingFileSettings['sidebar']> | 'topics' | null;
  search?: string;
  grade?: HadithGrade | 'all';
  order?: HadithSortOrder;
  sections?: Partial<Record<HadithSection, boolean>>;
}

export interface SuhufConfig {
  recitationAyah?: number;
  fileTreeFolders?: Record<string, boolean>;
  layout?: SuhufLayout;
  panels?: SuhufPanel[];
  positions?: Record<string, SuhufPosition>;
  connectionTargets?: Record<string, ConnectionTarget>;
  connectionHistory?: ConnectionHistory;
  readingFiles?: Record<string, SuhufReadingFileSettings>;
}

export interface Suhuf {
  tabsRevision?: number;
  _id: string;
  title: string;
  config?: SuhufConfig;
  unavailableFileIds?: string[];
}
