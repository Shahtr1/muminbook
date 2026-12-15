import type { ReactNode } from 'react';
import type {
  QuranDivisionColors,
  QuranDivisionType,
  QuranStructure,
} from '@muminbook/core';
import type { ReadingPassageStore } from '../readingPassageStore';
import type { QuranDivisionSelection, Surah } from '../types';
import { Box, Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '../../ui/SomethingWentWrong';
import { getReadingPanelParams } from '../api/readingPagesOptions';
import {
  QuranContent,
  type QuranReaderInteraction,
} from './content/QuranContent';
import { ReadingContentLoader } from './ReadingContentLoader';
import { ReadingToolSidebar } from './ReadingToolSidebar';
import { EnglishContent } from './content/EnglishContent';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';
import { READING_TEXT_SCALE } from '@muminbook/core';

export const ReadingViewPanel = ({
  source,
  division,
  sidebar,
  showToolbars = true,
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
  scrollLocked = false,
  followUuid,
  textScale = READING_TEXT_SCALE.default,
  onTextScaleChange,
  quranInteraction,
}: {
  source?: string;
  division?: QuranDivisionSelection;
  sidebar?: ReactNode;
  showToolbars?: boolean;
  surahs: readonly Pick<Surah, '_id' | 'name'>[];
  quranStructure?: QuranStructure;
  scrollbarClassName?: string;
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  passageStore: ReadingPassageStore;
  navigationRevision?: number;
  jumpRevision?: number;
  scrollLocked?: boolean;
  followUuid?: number;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
  quranInteraction?: QuranReaderInteraction;
} & Pick<ReadingFlowViewport, 'initialPosition' | 'onPositionChange'>) => {
  const { surface } = useSemanticColors();
  const bgContentColor = surface.content;

  const renderContent = () => {
    const params = getReadingPanelParams(source, division, quranStructure);
    if (!params) {
      console.error('config not present');
      return <SomethingWentWrong />;
    }

    const { divisionType, divisionNumber, category } = params;

    return (
      <ReadingContentLoader
        key={`${source}:${divisionType}:${divisionNumber}:${navigationRevision}:${jumpRevision}:${scrollLocked}`}
        {...params}
        className={scrollbarClassName}
        initialPosition={initialPosition}
        onPositionChange={onPositionChange}
        onPassageChange={passageStore.setPassage}
        scrollLocked={scrollLocked}
        followUuid={followUuid}
        recordInitialPosition={
          !scrollLocked && navigationRevision > 0 && jumpRevision === 0
        }
        render={(data, viewport) =>
          category === 'quran' ? (
            <QuranContent
              data={data}
              surahs={surahs}
              filterType={filterType}
              divisionColors={divisionColors}
              textScale={textScale}
              interaction={quranInteraction}
              {...viewport}
            />
          ) : (
            <EnglishContent
              data={data}
              textScale={textScale}
              filterType={filterType}
              divisionColors={divisionColors}
              {...viewport}
            />
          )
        }
      />
    );
  };

  return (
    <Flex
      flex={1}
      minH={0}
      minW={0}
      overflow="hidden"
      bgColor={bgContentColor}
      w="100%"
    >
      {sidebar && (
        <Box display={showToolbars ? 'contents' : 'none'}>{sidebar}</Box>
      )}
      {renderContent()}

      {showToolbars && (
        <ReadingToolSidebar
          passageStore={source === 'uthmani' ? passageStore : undefined}
          textScale={textScale}
          onTextScaleChange={onTextScaleChange}
        />
      )}
    </Flex>
  );
};
