import { useQuranRecitation } from '../../../recitation/hooks/useQuranRecitation';
import { Button, Flex } from '@chakra-ui/react';
import { quranAyahUuid, QuranDivisionType } from '@muminbook/core';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState } from 'react';
import { suhufAyahBackgrounds } from '../../../suhufColors';
import { suhufAnnotationControlStyles } from '../../../suhufIdentity';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { BookmarksIcon } from '../../icons/BookmarksIcon';
import commentCursor from '../../icons/comment-cursor.svg?url';
import highlightCursor from '../../icons/highlight-cursor.svg?url';
import { suhufScrollbarClassName } from '../../scrollbar/SuhufScrollbar';
import { ReadingSidebarPanel } from '../../sidebar/ReadingSidebarPanel';
import { AyahJumpPopover } from '../AyahJumpPopover';
import { BookAnnotationMarkers } from '../BookAnnotationMarkers';
import { SahihFootnotes, type FootnoteSelection } from '../SahihFootnotes';
import { linkDestinationSurfaces } from '../linkDestinationAppearance';
import { sahihReadingAppearance } from '../sahihReadingAppearance';
import { tafsirReadingAppearance } from '../tafsirReadingAppearance';
import type { BookReaderProps } from './workspacePaneTypes';

export function WorkspaceQuranPane({
  panel,
  source,
  width,
  divisionColors,
  onDestinationSelect,
  position,
  savePosition,
  reader,
}: BookReaderProps) {
  const { surface } = useSemanticColors();
  const {
    suhuf,
    showReadingToolbars,
    surahs,
    quranStructure,
    selectDivision,
    updateReadingFile,
    navigateToAyah,
    selectConnectionPassage,
  } = useSuhufWorkspaceContext();
  const {
    activeTool,
    bookMarkers,
    bookRoot,
    chooseTool,
    currentPassage,
    currentBookmark,
    bookmarkPending,
    isPending,
    jumpRevision,
    onTextScaleChange,
    passageStore,
    pendingJump,
    readingSettings,
    textScale,
    toggleBookmark,
  } = reader;
  const recitation = useQuranRecitation(
    onDestinationSelect ? null : panel.activeTabId,
    source,
    panel.active,
    passageStore
  );
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const [navigationRevision, setNavigationRevision] = useState(0);
  const [destinationJump, setDestinationJump] = useState<{
    uuid: number;
    revision: number;
  }>();
  const tabId = panel.activeTabId;
  const footnotesOpen = readingSettings?.footnotesOpen ?? true;
  const openFootnote = (uuid: number, id: number) => {
    setFootnoteSelection({
      uuid,
      id,
      readingUuid: passageStore.getPassage()?.uuid,
    });
    if (!footnotesOpen)
      updateReadingFile(source, () => ({ footnotesOpen: true }));
  };
  const filterType =
    panel.divisionFilter ??
    panel.division?.divisionType ??
    QuranDivisionType.Surah;
  const jumpToDivision = (division: QuranDivisionSelection) => {
    passageStore.setPassage(undefined);
    setNavigationRevision((revision) => revision + 1);
    selectDivision(panel.direction, division);
  };
  const jump = onDestinationSelect ? destinationJump : pendingJump;
  const jumpPosition = onDestinationSelect ? undefined : pendingJump?.position;
  const destinationSurfaces = onDestinationSelect
    ? linkDestinationSurfaces(surface)
    : undefined;
  return (
    <Flex flex="1" minH={0} minW={0} position="relative">
      <Flex
        ref={bookRoot}
        flex="1"
        minH={0}
        minW={0}
        css={[
          suhufAnnotationControlStyles,
          activeTool === 'text-select' || onDestinationSelect
            ? undefined
            : {
                '& [data-reading-text], & [data-reading-text] *': {
                  cursor: `url("${activeTool === 'highlight' ? highlightCursor : commentCursor}") 3 21, crosshair`,
                },
              },
        ]}
      >
        <ReadingViewPanel
          activeTool={activeTool}
          onToolSelect={chooseTool}
          source={source}
          onPassageSelect={
            onDestinationSelect ??
            ((passage) => {
              const surahId = surahs.find(
                (surah) => surah.uuid === passage.divisions.surah
              )?._id;
              selectConnectionPassage(
                source,
                passage,
                panel.direction,
                recitation.select && surahId
                  ? () => {
                      void recitation.select?.(
                        {
                          uuid: passage.uuid,
                          ayahNumber: passage.ayahNumber,
                          surahId,
                        },
                        false
                      );
                    }
                  : undefined,
                undefined,
                activeTool === 'text-select' ? undefined : activeTool
              );
            })
          }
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
          initialPosition={
            jump
              ? (jumpPosition ?? {
                  id: `ayah-${jump.uuid}`,
                  uuid: jump.uuid,
                  offset: 0,
                })
              : navigationRevision === 0
                ? position
                : undefined
          }
          onPositionChange={onDestinationSelect ? undefined : savePosition}
          navigationRevision={navigationRevision}
          jumpRevision={jump?.revision ?? jumpRevision}
          passageStore={passageStore}
          translationAppearance={sahihReadingAppearance}
          tafsirAppearance={tafsirReadingAppearance}
          onFootnoteSelect={
            source === 'sahih' && !onDestinationSelect
              ? openFootnote
              : undefined
          }
          renderTranslationFooter={
            source === 'sahih' && !onDestinationSelect
              ? (ayat) => (
                  <SahihFootnotes
                    ayat={ayat}
                    passageStore={passageStore}
                    selection={footnoteSelection}
                    expanded={footnotesOpen}
                    onToggle={() => {
                      setFootnoteSelection(undefined);
                      updateReadingFile(source, (settings) => ({
                        footnotesOpen: !(settings.footnotesOpen ?? true),
                      }));
                    }}
                  />
                )
              : undefined
          }
          renderPosition={
            (tabId || onDestinationSelect) && surahs.length
              ? (passage) => {
                  const reference = (
                    <AyahJumpPopover
                      surah={passage.divisions.surah}
                      ayah={passage.ayahNumber}
                      surahs={surahs}
                      onJump={(surah, ayah) => {
                        if (!onDestinationSelect) {
                          navigateToAyah(`${suhuf._id}:${tabId}`, surah, ayah);
                          return;
                        }
                        const uuid = quranAyahUuid(surahs, surah, ayah);
                        if (uuid)
                          setDestinationJump((previous) => ({
                            uuid,
                            revision: (previous?.revision ?? 0) + 1,
                          }));
                      }}
                    />
                  );
                  return onDestinationSelect ? (
                    <Flex align="center" gap="1">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => onDestinationSelect(passage)}
                      >
                        Use this passage
                      </Button>
                      <Flex w="8" flexShrink={0} justify="center">
                        {reference}
                      </Flex>
                    </Flex>
                  ) : (
                    reference
                  );
                }
              : undefined
          }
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
