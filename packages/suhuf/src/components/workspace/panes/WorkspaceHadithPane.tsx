import { Flex } from '@chakra-ui/react';
import type { HadithCollection } from '@muminbook/core';
import { suhufAnnotationControlStyles } from '../../../suhufIdentity';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { BookAnnotationMarkers } from '../BookAnnotationMarkers';
import { HadithReader } from '../HadithReader';
import type { BookReaderProps } from './workspacePaneTypes';

function ignoreHadithPosition() {}

export function WorkspaceHadithPane({
  panel,
  source,
  width,
  onDestinationSelect,
  position,
  savePosition,
  reader,
}: BookReaderProps & { source: HadithCollection }) {
  const { selectConnectionPassage, showReadingToolbars, updateReadingFile } =
    useSuhufWorkspaceContext();
  const {
    activeTool,
    bookMarkers,
    setBookRoot,
    chooseTool,
    jumpRevision,
    pendingJump,
    readingSettings,
    textScale,
    onTextScaleChange,
    bookmarkData,
    bookmarkPending,
    isPending,
    toggleBookmark,
  } = reader;

  return (
    <Flex
      ref={setBookRoot}
      position="relative"
      flex="1"
      minH={0}
      minW={0}
      css={suhufAnnotationControlStyles}
    >
      <HadithReader
        key={`${source}:${pendingJump?.revision ?? jumpRevision}`}
        source={source}
        position={pendingJump?.position ?? position}
        preferPositionLanguage={Boolean(pendingJump)}
        annotationTarget={pendingJump?.annotation}
        settings={onDestinationSelect ? undefined : readingSettings?.hadith}
        initialListOpen={
          !onDestinationSelect &&
          readingSettings?.sidebar === 'list' &&
          readingSettings.sidebarOpen
        }
        onSettingsChange={
          onDestinationSelect
            ? undefined
            : (edit) =>
                updateReadingFile(source, (saved) => ({
                  hadith: edit(saved.hadith ?? {}),
                }))
        }
        onPositionChange={
          onDestinationSelect ? ignoreHadithPosition : savePosition
        }
        onPassageSelect={(uuid, language, rect) => {
          if (onDestinationSelect) onDestinationSelect({ uuid }, language);
          else
            selectConnectionPassage(
              source,
              { uuid },
              panel.direction,
              undefined,
              rect,
              activeTool === 'text-select' ? undefined : activeTool,
              language
            );
        }}
        onBookmark={
          onDestinationSelect
            ? undefined
            : (uuid, language) => void toggleBookmark(uuid, language)
        }
        bookmarked={(uuid) =>
          bookmarkData?.items.some((item) => item.uuid === uuid) ?? false
        }
        bookmarkPending={bookmarkPending || isPending}
        drawerWidth={
          width ? Math.max(100, Math.min(264, width - 78)) : undefined
        }
        textScale={{ en: textScale, ar: textScale }}
        activeTool={
          onDestinationSelect || !showReadingToolbars ? undefined : activeTool
        }
        onToolSelect={chooseTool}
        onTextScaleChange={
          onDestinationSelect || !showReadingToolbars
            ? undefined
            : onTextScaleChange
        }
      />
      <BookAnnotationMarkers {...bookMarkers} />
    </Flex>
  );
}
