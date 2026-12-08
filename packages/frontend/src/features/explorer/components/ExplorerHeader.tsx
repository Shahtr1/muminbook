import { isNativeApp } from '@/app/platform/platform';
import { Box, Flex, Text } from '@chakra-ui/react';

export const ExplorerHeader = ({ isFolderView }) => {
  return (
    <Flex
      flexDirection="column"
      flexShrink={0}
      gap={2}
      px={{ base: 2, sm: 8 }}
      minH={
        isFolderView
          ? { base: 'reading-header-sm', sm: 'reading-header-lg' }
          : undefined
      }
    >
      <Text fontSize={{ base: 'l', sm: 'xl' }}>
        {isFolderView ? 'File Explorer' : 'Explore Islamic Knowledge & Wisdom'}
      </Text>
      {isFolderView ? (
        <Text fontSize={{ base: 'text12', sm: '14px' }}>
          Select a file or browse subfolders
        </Text>
      ) : (
        !isNativeApp && (
          <Box
            display={{ base: 'none', md: 'block' }}
            minH="3rem"
            maxH="8rem"
            overflowY="auto"
            tabIndex={0}
            role="region"
            aria-label="Reading introduction"
            css={{
              scrollbarWidth: 'thin',
              '&::-webkit-scrollbar': { display: 'block', width: '6px' },
            }}
          >
            <Text fontSize={{ base: 'text12', sm: '14px' }}>
              Deepen your understanding of Islam through a vast collection of
              authentic books on Quran, Hadith, Tafsir, and Seerah. Whether
              you're exploring the teachings of Prophet Muhammad ﷺ, studying the
              meanings of the Quran, or learning about Islamic rulings, you'll
              find trusted sources to guide your journey.
            </Text>
            <Text fontSize={{ base: 'text12', sm: '14px' }}>
              Select a book to start explorer and enrich your knowledge today!
            </Text>
          </Box>
        )
      )}
    </Flex>
  );
};
