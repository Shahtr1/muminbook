import { READING_TEXT_SCALE } from '@muminbook/core';
import type { ReactNode } from 'react';
import { SomethingWentWrong } from '../../../ui/SomethingWentWrong';
import type { getReadingPanelParams } from '../../api/readingPagesOptions';
import type { AyahContent } from '../../types';
import { EnglishContent } from '../content/EnglishContent';
import { QuranContent } from '../content/QuranContent';
import { TafsirContent } from '../content/TafsirContent';
import { ReadingContentLoader } from '../ReadingContentLoader';
import type { ReadingViewPanelProps } from './readingViewTypes';

export function ReadingViewContent({
  source,
  readingParams: params,
  pageReader,
  transparentErrors,
  scrollbarClassName,
  initialPosition,
  onPositionChange,
  passageStore,
  navigationRevision = 0,
  jumpRevision = 0,
  textScale = READING_TEXT_SCALE.default,
  translationAppearance,
  tafsirAppearance,
  selectedPassageUuid,
  readOnly,
  onPassageSelect,
  surahs,
  filterType,
  divisionColors,
  quranInteraction,
  onFootnoteSelect,
  horizontalToolbar,
  hasTranslationExtras,
  renderPageExtras,
}: ReadingViewPanelProps & {
  readingParams: ReturnType<typeof getReadingPanelParams>;
  horizontalToolbar: boolean;
  hasTranslationExtras: boolean;
  renderPageExtras?: (
    items: AyahContent[],
    isTranslation: boolean
  ) => ReactNode;
}) {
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
        renderPageExtras &&
        (horizontalToolbar ||
          (category === 'translation' && hasTranslationExtras))
          ? (items) => renderPageExtras(items, category === 'translation')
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
        if (category === 'quran')
          return (
            <QuranContent
              data={data}
              surahs={surahs}
              filterType={filterType}
              divisionColors={divisionColors}
              textScale={textScale}
              interaction={quranInteraction}
              {...viewport}
            />
          );
        if (category === 'tafsir')
          return (
            <TafsirContent
              data={data}
              textScale={textScale}
              appearance={tafsirAppearance}
              {...viewport}
            />
          );
        return (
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
}
