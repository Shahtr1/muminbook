import {
  useState,
  type ComponentProps,
  type ReactNode,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  QuranDivisionColors,
  QuranDivisionType,
  QuranPassage,
  QuranStructure,
} from '@muminbook/core';
import type { ReadingPassageStore } from '../readingPassageStore';
import type { AyahContent, QuranDivisionSelection, Surah } from '../types';
import { Box, Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '../../ui/SomethingWentWrong';
import { getReadingPanelParams } from '../api/readingPagesOptions';
import {
  QuranContent,
  type QuranReaderInteraction,
} from './content/QuranContent';
import { ReadingContentLoader } from './ReadingContentLoader';
import {
  ReadingToolSidebar,
  horizontalReadingToolbarOverlay,
} from './ReadingToolSidebar';
import { TafsirContent } from './content/TafsirContent';
import { EnglishContent } from './content/EnglishContent';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';
import { READING_TEXT_SCALE } from '@muminbook/core';

export const ReadingViewPanel = ({
  source,
  division,
  sidebar,
  showToolbars = true,
  toolbarOrientation = 'vertical',
  toolbarBackground,
  renderReadingTools,
  activeTool,
  onToolSelect,
  surahs,
  quranStructure,
  scrollbarClassName,
  initialPosition,
  onPositionChange,
  filterType,
  divisionColors,
  passageStore,
  navigationRevision = 0,
  jumpRevision = 0,
  textScale = READING_TEXT_SCALE.default,
  onTextScaleChange,
  renderPosition,
  translationAppearance,
  tafsirAppearance,
  onFootnoteSelect,
  renderTranslationFooter,
  renderTranslationAside,
  quranInteraction,
  onPassageSelect,
  selectedPassageUuid,
  readOnly = false,
  transparentErrors = false,
  bookmarkAction,
  pageReader,
}: {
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
} & Pick<ReadingFlowViewport, 'initialPosition' | 'onPositionChange'>) => {
  const { surface } = useSemanticColors();
  // The keyed loader owns page data. The footer sits below the entire reader row.
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  const [asideSlot, setAsideSlot] = useState<HTMLDivElement | null>(null);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLDivElement | null>(null);
  const bgContentColor = surface.content;

  const horizontalToolbar = toolbarOrientation === 'horizontal';
  const readingTools =
    showToolbars &&
    (renderReadingTools ? (
      renderReadingTools()
    ) : (
      <ReadingToolSidebar
        activeTool={activeTool}
        onToolSelect={(tool) =>
          onToolSelect?.(tool as 'text-select' | 'comment' | 'highlight')
        }
        orientation={toolbarOrientation}
        background={toolbarBackground}
        passageStore={
          horizontalToolbar || source === 'indopak' || renderPosition
            ? passageStore
            : undefined
        }
        renderPosition={renderPosition}
        textScale={textScale}
        onTextScaleChange={onTextScaleChange}
        bookmarkAction={bookmarkAction}
      />
    ));

  const renderContent = () => {
    const params = getReadingPanelParams(source, division, quranStructure);
    if (!params) {
      console.error('config not present');
      return <SomethingWentWrong transparent={transparentErrors} />;
    }

    const { divisionType, divisionNumber, category } = params;

    return (
      <ReadingContentLoader
        key={`${source}:${divisionType}:${divisionNumber}:${navigationRevision}:${jumpRevision}`}
        {...params}
        pageReader={pageReader}
        transparentErrors={transparentErrors}
        className={scrollbarClassName}
        viewportStyles={
          category === 'tafsir'
            ? tafsirAppearance?.viewport
            : category === 'translation'
              ? translationAppearance?.viewport
              : undefined
        }
        initialPosition={initialPosition}
        onPositionChange={onPositionChange}
        onPassageChange={passageStore.setPassage}
        recordInitialPosition={navigationRevision > 0 && jumpRevision === 0}
        renderFooter={
          horizontalToolbar ||
          (category === 'translation' &&
            (renderTranslationFooter || renderTranslationAside))
            ? (items) => (
                <>
                  {toolbarSlot &&
                    items.length > 0 &&
                    createPortal(readingTools, toolbarSlot)}
                  {category === 'translation' &&
                    renderTranslationFooter &&
                    footerSlot &&
                    createPortal(renderTranslationFooter(items), footerSlot)}
                  {category === 'translation' &&
                    renderTranslationAside &&
                    asideSlot &&
                    createPortal(renderTranslationAside(items), asideSlot)}
                </>
              )
            : undefined
        }
        render={(data, readingViewport) => {
          const selectedUuid =
            category === 'tafsir' && selectedPassageUuid !== undefined
              ? data.find(
                  ({ uuid, content }) =>
                    uuid <= selectedPassageUuid &&
                    (content.tafsir?.endUuid ?? uuid) >= selectedPassageUuid
                )?.passage?.uuid
              : selectedPassageUuid;
          const viewport = {
            ...readingViewport,
            selectedPassageUuid: selectedUuid,
            onPassageSelect: readOnly ? undefined : onPassageSelect,
            ...(readOnly && { selectWholeItems: false }),
          };
          return category === 'quran' ? (
            <QuranContent
              data={data}
              surahs={surahs}
              filterType={filterType}
              divisionColors={divisionColors}
              textScale={textScale}
              interaction={quranInteraction}
              {...viewport}
            />
          ) : category === 'tafsir' ? (
            <TafsirContent
              data={data}
              textScale={textScale}
              appearance={tafsirAppearance}
              {...viewport}
            />
          ) : (
            <EnglishContent
              data={data}
              surahs={surahs}
              appearance={translationAppearance}
              onFootnoteSelect={onFootnoteSelect}
              selectionBackgrounds={quranInteraction?.backgrounds}
              textScale={textScale}
              filterType={filterType}
              divisionColors={divisionColors}
              {...viewport}
            />
          );
        }}
      />
    );
  };

  return (
    <Flex
      flex={1}
      minH={0}
      minW={0}
      position="relative"
      overflow="hidden"
      bgColor={bgContentColor}
      w="100%"
      direction="column"
    >
      <Flex flex={1} minH={0} minW={0}>
        {sidebar && (
          <Box
            display={showToolbars && !horizontalToolbar ? 'contents' : 'none'}
          >
            {sidebar}
          </Box>
        )}
        {horizontalToolbar ? (
          <Flex position="relative" flex="1" minH={0} minW={0}>
            {renderContent()}
            {showToolbars && (
              <Box ref={setToolbarSlot} css={horizontalReadingToolbarOverlay} />
            )}
          </Flex>
        ) : (
          renderContent()
        )}

        {!horizontalToolbar && readingTools}
        {renderTranslationAside && (
          <Flex ref={setAsideSlot} flexShrink={0} minH={0} />
        )}
      </Flex>
      {renderTranslationFooter && <Box ref={setFooterSlot} flexShrink={0} />}
    </Flex>
  );
};
