import spacings from '@/ui/theme/spacings';
import { Box, Flex, useBreakpointValue } from '@chakra-ui/react';
import { useColorModeValue } from '@/app/platform/ColorMode';
import { useIsMyFilesEmpty } from '@/features/explorer/hooks/useIsMyFilesEmpty';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { useReadings } from '@/features/reading/hooks/useReadings';
import Book from '@/features/reading/components/Book/Book';
import { isWithinLastDays } from '@muminbook/shared';
import { Folder } from '@/features/explorer/components/Folder';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const ExplorerList = () => {
  const gapSize = useBreakpointValue({
    base: '80px',
    md: '100px',
  });

  const bgColor = useColorModeValue('bg.light', 'bg.dark');

  const { border } = useSemanticColors();

  const {
    emptyMyFiles,
    isPending: isMyFilesEmptyPending,
    isError: isMyFilesEmptyError,
  } = useIsMyFilesEmpty();

  const {
    readings,
    isPending: isReadingPending,
    isError: isReadingError,
  } = useReadings();

  const isPending = isMyFilesEmptyPending || isReadingPending;
  const isError = isMyFilesEmptyError || isReadingError;

  if (isPending) return <Loader data-testid="explorer-loading" />;
  if (isError) return <SomethingWentWrong data-testid="explorer-error" />;

  const winManagerHeight = parseInt(spacings.sizes['win-manager-height']);

  return (
    <Flex
      data-testid="explorer-list"
      gap={gapSize}
      pt={5}
      width="100%"
      wrap="wrap"
      justify="center"
      pos="relative"
      pb={{ base: 100, md: 180 }}
    >
      {readings.map((item) => {
        const newBook = isWithinLastDays(item.createdAt, 5);

        return (
          <Box
            key={item._id}
            w="100%"
            css={{
              '@media (min-width: 1250px)': { width: 'calc(50% - 50px)' },
            }}
            display="flex"
            justifyContent="center"
          >
            <Book
              data-testid="explorer-reading-book"
              coverColor={item.coverColor}
              captionTitle={item.label}
              uuid={item.uuid}
              description={item.description}
              imageSrc={`/images/book-covers/${item.image}`}
              ribbon={newBook && 'New'}
              pageText={item.pageText}
              author={item.author}
            />
          </Box>
        );
      })}
      <Box
        pos="fixed"
        bottom={{
          base: `${winManagerHeight}px`,
          md: `${winManagerHeight + 8}px`,
        }}
        right={{ base: 0, md: 7 }}
        left={{ base: 0, md: 'unset' }}
        p={{ base: 'unset', md: 7 }}
        borderRadius={{ base: '10px', md: '500px' }}
        display="inline-block"
        height="fit-content"
        zIndex={999}
        bgColor={bgColor}
        width={{ base: 'fit-content' }}
        borderWidth={{ base: 0, md: '1px' }}
        borderBottomRadius={{ base: 'none' }}
        borderStyle="solid"
        borderColor={border.default}
      >
        <Folder
          data-testid="explorer-reading-folder"
          dimensions="90px"
          resource={{ empty: emptyMyFiles }}
          isMainEntry
          bgColor="unset"
          shadow="none"
        />
      </Box>
    </Flex>
  );
};
