import type { ReactNode } from 'react';
import type { QuranDivisionSelection, Surah } from '@/features/reading/types';
import { Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { getReadingPanelParams } from '@/features/reading/api/readingPagesOptions';
import { QuranContent } from '@/features/reading/components/content/QuranContent';
import { ReadingContentLoader } from '@/features/reading/components/ReadingContentLoader';
import { ReadingToolSidebar } from '@/features/reading/components/ReadingToolSidebar';
import { EnglishContent } from '@/features/reading/components/content/EnglishContent';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const ReadingViewPanel = ({
  source,
  division,
  sidebar,
  surahs,
  scrollbarClassName,
}: {
  source?: string;
  division?: QuranDivisionSelection;
  sidebar?: ReactNode;
  surahs: readonly Pick<Surah, '_id' | 'name'>[];
  scrollbarClassName?: string;
}) => {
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
        key={`${source}:${divisionType}:${divisionNumber}`}
        {...params}
        className={scrollbarClassName}
        render={(data, viewport) =>
          category === 'quran' ? (
            <QuranContent data={data} surahs={surahs} {...viewport} />
          ) : (
            <EnglishContent data={data} {...viewport} />
          )
        }
      />
    );
  };

  return (
    <Flex height="100%" overflowY="auto" bgColor={bgContentColor} w="100%">
      {sidebar}
      {renderContent()}

      <ReadingToolSidebar />
    </Flex>
  );
};
