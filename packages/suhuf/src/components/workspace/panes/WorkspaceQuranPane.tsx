import { Flex } from '@chakra-ui/react';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufAyahBackgrounds } from '../../../suhufColors';
import { suhufAnnotationControlStyles } from '../../../suhufIdentity';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { BookmarksIcon } from '../../icons/BookmarksIcon';
import commentCursor from '../../icons/comment-cursor.svg?url';
import highlightCursor from '../../icons/highlight-cursor.svg?url';
import { suhufScrollbarClassName } from '../../scrollbar/SuhufScrollbar';
import { ReadingSidebarPanel } from '../../sidebar/ReadingSidebarPanel';
import { BookAnnotationMarkers } from '../BookAnnotationMarkers';
import { linkDestinationSurfaces } from '../linkDestinationAppearance';
import { sahihReadingAppearance } from '../sahihReadingAppearance';
import { tafsirReadingAppearance } from '../tafsirReadingAppearance';
import { useQuranPaneFootnotes } from './hooks/useQuranPaneFootnotes';
import { useQuranPaneNavigation } from './hooks/useQuranPaneNavigation';
import { useQuranPaneSelection } from './hooks/useQuranPaneSelection';
import type { BookReaderProps } from './workspacePaneTypes';

export function WorkspaceQuranPane(props: BookReaderProps) {
  const {
    panel,
    source,
    width,
    divisionColors,
    onDestinationSelect,
    savePosition,
    reader,
  } = props;
  const { surface } = useSemanticColors();
  const { showReadingToolbars, surahs, quranStructure } =
    useSuhufWorkspaceContext();
  const {
    activeTool,
    bookMarkers,
    bookRoot,
    chooseTool,
    currentPassage,
    currentBookmark,
    bookmarkPending,
    isPending,
    onTextScaleChange,
    passageStore,
    textScale,
    toggleBookmark,
  } = reader;
  const {
    filterType,
    jumpToDivision,
    initialPosition,
    navigationRevision,
    jumpRevision,
    renderPosition,
  } = useQuranPaneNavigation(props);
  const selectPassage = useQuranPaneSelection(props);
  const footnotes = useQuranPaneFootnotes(props);
  const destinationSurfaces = onDestinationSelect
    ? linkDestinationSurfaces(surface)
    : undefined;

  const annotationCursor =
    activeTool === 'text-select' || onDestinationSelect
      ? undefined
      : {
          '& [data-reading-text], & [data-reading-text] *': {
            cursor: `url("${activeTool === 'highlight' ? highlightCursor : commentCursor}") 3 21, crosshair`,
          },
        };

  return (
    <Flex flex="1" minH={0} minW={0} position="relative">
      <Flex
        ref={bookRoot}
        flex="1"
        minH={0}
        minW={0}
        css={[suhufAnnotationControlStyles, annotationCursor]}
      >
        <ReadingViewPanel
          activeTool={activeTool}
          onToolSelect={chooseTool}
          source={source}
          onPassageSelect={selectPassage}
          textScale={textScale}
          onTextScaleChange={
            onDestinationSelect ? undefined : onTextScaleChange
          }
          bookmarkAction={
            !onDestinationSelect && panel.source
              ? {
                  saved: Boolean(currentBookmark),
                  disabled: !currentPassage || isPending || bookmarkPending,
                  content: <BookmarksIcon stacked={false} />,
                  onClick: () => void toggleBookmark(),
                }
              : undefined
          }
          showToolbars={onDestinationSelect ? true : showReadingToolbars}
          toolbarOrientation={onDestinationSelect ? 'horizontal' : 'vertical'}
          toolbarBackground={destinationSurfaces?.section}
          division={panel.division}
          surahs={surahs}
          quranStructure={quranStructure}
          sidebar={
            !onDestinationSelect && (
              <ReadingSidebarPanel
                panel={panel}
                paneWidth={width}
                passageStore={passageStore}
                filterType={filterType}
                divisionColors={divisionColors}
                onSelectDivision={jumpToDivision}
              />
            )
          }
          scrollbarClassName={suhufScrollbarClassName}
          initialPosition={initialPosition}
          onPositionChange={onDestinationSelect ? undefined : savePosition}
          navigationRevision={navigationRevision}
          jumpRevision={jumpRevision}
          passageStore={passageStore}
          translationAppearance={sahihReadingAppearance}
          tafsirAppearance={tafsirReadingAppearance}
          {...footnotes}
          renderPosition={renderPosition}
          filterType={filterType}
          divisionColors={divisionColors}
          quranInteraction={{
            backgrounds: suhufAyahBackgrounds,
          }}
        />
      </Flex>
      <BookAnnotationMarkers {...bookMarkers} />
    </Flex>
  );
}
