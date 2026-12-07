import type { ComponentType } from 'react';
import type { AyahContent } from '@/features/reading/types';
import type { Direction } from '@/features/suhuf/types';
import { Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { QuranDivisionType } from '@muminbook/shared';
import { QuranContent } from '@/features/reading/components/content/QuranContent';
import { ReadingContentLoader } from '@/features/reading/components/ReadingContentLoader';
import { ReadingSidebarPanel } from '@/features/reading/components/ReadingSidebarPanel';
import { ReadingToolSidebar } from '@/features/reading/components/ReadingToolSidebar';
import { EnglishContent } from '@/features/reading/components/content/EnglishContent';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const ReadingViewPanel = ({
  source,
  direction,
}: {
  source?: string;
  direction: Direction;
}) => {
  const { surface } = useSemanticColors();
  const readingRegistry: Record<
    string,
    | {
        divisionType: string;
        component: ComponentType<{ data: AyahContent[] }>;
        category: string;
      }
    | undefined
  > = {
    uthmani: {
      divisionType: QuranDivisionType.Surah,
      component: QuranContent,
      category: 'quran',
    },
    sahih: {
      divisionType: QuranDivisionType.Surah,
      component: EnglishContent,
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

    const { divisionType, component: Component, category } = config;

    return (
      <ReadingContentLoader
        source={source}
        divisionType={divisionType}
        category={category}
        render={(data) => <Component data={data} />}
      />
    );
  };

  return (
    <Flex height="100%" overflowY="auto" bgColor={bgContentColor} w="100%">
      <ReadingSidebarPanel direction={direction} />
      <Flex
        flex={1}
        w="100%"
        flexDir="column"
        overflow="auto"
        scrollBehavior="smooth"
        py={1}
      >
        {renderContent()}
      </Flex>

      <ReadingToolSidebar />
    </Flex>
  );
};
