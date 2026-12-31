import { isHadithCollection } from '@muminbook/core';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { WorkspaceHadithPane } from '../components/workspace/panes/WorkspaceHadithPane';
import { WorkspaceQuranPane } from '../components/workspace/panes/WorkspaceQuranPane';
import type { BookReaderStrategy } from '../components/workspace/panes/workspacePaneTypes';

export const suhufBookReaders: readonly BookReaderStrategy[] = [
  ({ source, ...readerProps }) =>
    isHadithCollection(source) ? (
      <WorkspaceHadithPane {...readerProps} source={source} />
    ) : undefined,
  (readerProps) =>
    isQuranReadingSource(readerProps.source) ? (
      <WorkspaceQuranPane {...readerProps} />
    ) : undefined,
];
