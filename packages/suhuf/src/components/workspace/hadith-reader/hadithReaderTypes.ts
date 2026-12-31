import type {
  HadithCollection,
  HadithEntry,
  HadithGrade,
  HadithLanguage,
  HadithSortOrder,
} from '@muminbook/core';
import type { ReactNode } from 'react';
import type { BookAnnotation } from '../../../services/suhuf.service';
import type { HadithReaderSettings, SuhufPosition } from '../../../types';
import type { HadithGradeFilter } from '../../sidebar/HadithSidebarList';

export interface HadithReaderProps {
  source: HadithCollection;
  position?: SuhufPosition;
  onPositionChange: (position: SuhufPosition) => void;
  onPassageSelect?: (
    id: number,
    language: HadithLanguage,
    rect?: DOMRect
  ) => void;
  onBookmark?: (id: number, language: HadithLanguage) => void;
  bookmarked?: (id: number) => boolean;
  bookmarkPending?: boolean;
  readOnly?: boolean;
  drawerWidth?: number;
  initialListOpen?: boolean;
  settings?: HadithReaderSettings;
  onSettingsChange?: (
    edit: (settings: HadithReaderSettings) => HadithReaderSettings
  ) => void;
  preferPositionLanguage?: boolean;
  annotationTarget?: Pick<
    BookAnnotation,
    'selectedText' | 'section' | 'textOffset'
  > & { anchorOffset?: number };
  textScale?: Partial<Record<HadithLanguage, number>>;
  activeTool?: 'text-select' | 'highlight' | 'comment';
  onToolSelect?: (tool: 'text-select' | 'highlight' | 'comment') => void;
  onTextScaleChange?: (change: number) => void;
  renderConnectionTools?: (position: ReactNode) => ReactNode;
}

export type HadithTurnDirection = 'previous' | 'next';

export interface HadithListFilters {
  source: HadithCollection;
  search: string;
  grade: HadithGradeFilter;
  order: HadithSortOrder;
}

export interface HadithListCursor {
  id: number;
  grade?: HadithGrade;
  reference?: string;
}

export interface HadithListPage {
  items: HadithEntry[];
  next: number | null;
  nextGrade?: HadithGrade | null;
  nextReference?: string | null;
}

export interface HadithAnnotationAnchor {
  'data-reading-line': string;
  'data-reading-passage-uuid': number;
  'data-reading-text-offset': number;
  'data-reading-edition'?: string;
}
