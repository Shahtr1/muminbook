import type { ReactElement } from 'react';
import type {
  HadithLanguage,
  QuranDivisionColors,
  QuranPassage,
} from '@muminbook/core';
import type { useWorkspacePosition } from '../../../hooks/useWorkspacePosition';
import type { SuhufPanel } from '../../../types';
import type { useBookPaneState } from './hooks/useBookPaneState';

export interface WorkspacePaneContentProps {
  panel: SuhufPanel;
  width: number;
  divisionColors?: QuranDivisionColors;
  onDestinationSelect?: (
    passage: Pick<QuranPassage, 'uuid'>,
    language?: HadithLanguage
  ) => void;
}

export interface BookPaneProps
  extends WorkspacePaneContentProps, ReturnType<typeof useWorkspacePosition> {
  source: string;
}

export interface BookReaderProps extends BookPaneProps {
  reader: ReturnType<typeof useBookPaneState>;
}

export type BookReaderStrategy = (
  props: BookReaderProps
) => ReactElement | undefined;
