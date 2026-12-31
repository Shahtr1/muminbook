import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import type {
  QuranDivisionColors,
  QuranDivisionType,
  QuranPassage,
  QuranStructure,
} from '@muminbook/core';
import type { ReadingPassageStore } from '../../readingPassageStore';
import type { AyahContent, QuranDivisionSelection, Surah } from '../../types';
import type { QuranReaderInteraction } from '../content/QuranContent';
import type { EnglishContent } from '../content/EnglishContent';
import type { TafsirContent } from '../content/TafsirContent';
import type { ReadingContentLoader } from '../ReadingContentLoader';
import type { ReadingFlowViewport } from '../reader/VirtualReadingFlow';

export type ReadingViewPanelProps = {
  source?: string;
  division?: QuranDivisionSelection;
  sidebar?: ReactNode;
  showToolbars?: boolean;
  toolbarOrientation?: 'vertical' | 'horizontal';
  toolbarBackground?: string;
  renderReadingTools?: () => ReactNode;
  activeTool?: 'text-select' | 'comment' | 'highlight';
  onToolSelect?: (tool: 'text-select' | 'comment' | 'highlight') => void;
  surahs: readonly Pick<
    Surah,
    '_id' | 'name' | 'transliteration' | 'meaning'
  >[];
  quranStructure?: QuranStructure;
  scrollbarClassName?: string;
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  passageStore: ReadingPassageStore;
  navigationRevision?: number;
  jumpRevision?: number;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
  renderPosition?: (passage: QuranPassage) => ReactNode;
  translationAppearance?: ComponentProps<typeof EnglishContent>['appearance'];
  tafsirAppearance?: ComponentProps<typeof TafsirContent>['appearance'];
  onFootnoteSelect?: (uuid: number, id: number) => void;
  renderTranslationFooter?: (items: AyahContent[]) => ReactNode;
  renderTranslationAside?: (items: AyahContent[]) => ReactNode;
  quranInteraction?: QuranReaderInteraction;
  onPassageSelect?: (passage: QuranPassage) => void;
  selectedPassageUuid?: number;
  readOnly?: boolean;
  transparentErrors?: boolean;
  pageReader?: ComponentProps<typeof ReadingContentLoader>['pageReader'];
  bookmarkAction?: {
    saved: boolean;
    disabled?: boolean;
    content: ReactNode;
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  };
} & Pick<ReadingFlowViewport, 'initialPosition' | 'onPositionChange'>;
