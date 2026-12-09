import type { ReactNode } from 'react';
import type {
  AyahContent,
  QuranDivisionSelection,
  Surah,
} from '@/features/reading/types';
import { Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { QuranDivisionType } from '@muminbook/shared';
import { QuranContent } from '@/features/reading/components/content/QuranContent';
import { ReadingContentLoader } from '@/features/reading/components/ReadingContentLoader';
import { ReadingToolSidebar } from '@/features/reading/components/ReadingToolSidebar';
import { EnglishContent } from '@/features/reading/components/content/EnglishContent';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';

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
  const readingRegistry: Record<
    string,
    | {
        render: (
          data: AyahContent[],
          viewport: ReadingFlowViewport
        ) => ReactNode;
        category: string;
      }
    | undefined
  > = {
    uthmani: {
      render: (data, viewport) => (
        <QuranContent data={data} surahs={surahs} {...viewport} />
      ),
      category: 'quran',
    },
    sahih: {
      render: (data, viewport) => <EnglishContent data={data} {...viewport} />,
      category: 'translation',
    },
  };

  const bgContentColor = surface.content;

  const renderContent = () => {
    const config = source ? readingRegistry[source.toLowerCase()] : undefined;
    if (!source || !config) {
      console.error('config not present');
      return <SomethingWentWrong />;
    }

    const { render, category } = config;
    const divisionType = division?.divisionType ?? QuranDivisionType.Surah;
    const divisionNumber = division?.divisionNumber ?? 1;

    return (
      <ReadingContentLoader
        key={`${source}:${divisionType}:${divisionNumber}`}
        source={source}
        divisionType={divisionType}
        divisionNumber={divisionNumber}
        category={category}
        className={scrollbarClassName}
        render={render}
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
