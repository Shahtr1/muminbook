import { BookAnnotationsList } from './BookAnnotationsList';

export const HighlightsListContent = ({
  mode = 'highlights',
}: {
  mode?: 'highlights' | 'bookmarks';
}) => <BookAnnotationsList mode={mode} />;
