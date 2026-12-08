import { NoMatchingResults } from '@/ui/NoMatchingResults';
import { useSearchParams } from 'react-router-dom';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { useReadings } from '@/features/reading/hooks/useReadings';
import Book from '@/features/reading/components/Book/Book';
import { Box, Flex } from '@chakra-ui/react';
import { isWithinLastDays } from '@muminbook/shared';

const desktopColumnGap = 64;

export const ExplorerList = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get('q') ?? '').trim().toLowerCase();
  const { readings, isPending, isError } = useReadings();
  if (isPending) return <Loader data-testid="explorer-loading" />;
  if (isError) return <SomethingWentWrong data-testid="explorer-error" />;

  const visibleReadings = searchQuery
    ? readings.filter(({ label, author, description }) =>
        [label, author, description].some((value) =>
          value?.toLowerCase().includes(searchQuery)
        )
      )
    : readings;

  if (searchQuery && visibleReadings.length === 0) {
    return (
      <NoMatchingResults description="Try another book title or author." />
    );
  }

  return (
    <Flex
      data-testid="explorer-list"
      rowGap={{ base: 14, md: 32 }}
      columnGap={{ md: `${desktopColumnGap}px` }}
      pt={{ base: 8, md: 12 }}
      px={{ base: 4, md: 0 }}
      pb={8}
      width="100%"
      wrap="wrap"
      alignContent="flex-start"
      justify="center"
    >
      {visibleReadings.map((item) => (
        <Box
          key={item._id}
          w="100%"
          css={{
            '@media (min-width: 1250px)': {
              width: `calc(50% - ${desktopColumnGap / 2}px)`,
            },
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
            ribbon={isWithinLastDays(item.createdAt, 5) && 'New'}
            pageText={item.pageText}
            author={item.author}
          />
        </Box>
      ))}
    </Flex>
  );
};
