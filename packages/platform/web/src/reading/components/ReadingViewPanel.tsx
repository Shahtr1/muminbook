import type { ReactNode } from 'react';
import type {
  QuranDivisionColors,
  QuranDivisionType,
  QuranPassage,
} from '@muminbook/core';
import type { QuranDivisionSelection, Surah } from '../types';
import { Box, Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '../../ui/SomethingWentWrong';
import { getReadingPanelParams } from '../api/readingPagesOptions';
import { QuranContent } from './content/QuranContent';
import { ReadingContentLoader } from './ReadingContentLoader';
import { ReadingToolSidebar } from './ReadingToolSidebar';
import { EnglishContent } from './content/EnglishContent';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';

export const ReadingViewPanel = ({
  source,
  division,
  sidebar,
  showToolbars = true,
  surahs,
  scrollbarClassName,
  initialPosition,
  onPositionChange,
  onPassageChange,
  filterType,
  divisionColors,
  passage,
  navigationRevision = 0,
}: {
  source?: string;
  division?: QuranDivisionSelection;
  sidebar?: ReactNode;
  showToolbars?: boolean;
  surahs: readonly Pick<Surah, '_id' | 'name'>[];
  scrollbarClassName?: string;
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  passage?: QuranPassage;
  navigationRevision?: number;
} & Pick<
  ReadingFlowViewport,
  'initialPosition' | 'onPositionChange' | 'onPassageChange'
>) => {
  const { surface } = useSemanticColors();
  const bgContentColor = surface.content;

  const renderContent = () => {
    const params = getReadingPanelParams(source, division);
    if (!params) {
      console.error('config not present');
      return <SomethingWentWrong />;
    }

    const { divisionType, divisionNumber, category } = params;

    return (
      <ReadingContentLoader
        key={`${source}:${divisionType}:${divisionNumber}:${navigationRevision}`}
        {...params}
        className={scrollbarClassName}
        initialPosition={initialPosition}
        onPositionChange={onPositionChange}
        onPassageChange={onPassageChange}
        recordInitialPosition={navigationRevision > 0}
        render={(data, viewport) =>
          category === 'quran' ? (
            <QuranContent
              data={data}
              surahs={surahs}
              filterType={filterType}
              divisionColors={divisionColors}
              {...viewport}
            />
          ) : (
            <EnglishContent data={data} {...viewport} />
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
          passage={source === 'uthmani' ? passage : undefined}
        />
      )}
    </Flex>
  );
};
