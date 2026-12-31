import type { HadithEntry, HadithLanguage } from '@muminbook/core';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { BookmarksIcon } from '../../icons/BookmarksIcon';
import type { HadithReaderProps } from './hadithReaderTypes';

export function HadithReaderTools({
  entry,
  entryIsInCollection,
  displayedLanguage,
  activeTool,
  readOnly,
  onToolSelect,
  textScale,
  onTextScaleChange,
  onBookmark,
  bookmarked,
  bookmarkPending,
  renderConnectionTools,
}: Pick<
  HadithReaderProps,
  | 'activeTool'
  | 'readOnly'
  | 'onToolSelect'
  | 'textScale'
  | 'onTextScaleChange'
  | 'onBookmark'
  | 'bookmarked'
  | 'bookmarkPending'
  | 'renderConnectionTools'
> & {
  entry?: HadithEntry;
  entryIsInCollection: boolean;
  displayedLanguage: HadithLanguage;
}) {
  if (renderConnectionTools) return entry ? renderConnectionTools() : null;
  if (!activeTool && !onTextScaleChange) return null;

  return (
    <ReadingToolSidebar
      activeTool={activeTool}
      readOnly={readOnly}
      onToolSelect={(tool) => {
        if (
          tool === 'text-select' ||
          tool === 'highlight' ||
          tool === 'comment'
        )
          onToolSelect?.(tool);
      }}
      textScale={textScale?.[displayedLanguage]}
      onTextScaleChange={onTextScaleChange}
      bookmarkAction={
        onBookmark && entry && entryIsInCollection
          ? {
              saved: bookmarked?.(entry.id) ?? false,
              disabled: bookmarkPending,
              content: <BookmarksIcon stacked={false} />,
              onClick: () => onBookmark(entry.id, displayedLanguage),
            }
          : undefined
      }
    />
  );
}
