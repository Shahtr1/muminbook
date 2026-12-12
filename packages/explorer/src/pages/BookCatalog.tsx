import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { useSearchParams } from 'react-router-dom';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Book, useBooks } from '@muminbook/web/reading/catalog';
import { Box, Flex } from '@chakra-ui/react';
import { isWithinLastDays } from '@muminbook/core';
import { useEffect } from 'react';
import { getBookCover, preloadBookCovers } from './bookCovers';

const desktopColumnGap = 64;

export const BookCatalog = ({
  resolveCover,
}: {
  resolveCover?: (filename: string) => string | undefined;
}) => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get('q') ?? '').trim().toLowerCase();
  const { books, isPending, isError } = useBooks();
  useEffect(() => {
    if (!resolveCover) preloadBookCovers();
  }, [resolveCover]);
  if (isPending) return <Loader data-testid="explorer-loading" />;
  if (isError) return <SomethingWentWrong data-testid="explorer-error" />;

  const visibleBooks = searchQuery
    ? books.filter(({ label, author, description }) =>
        [label, author, description].some((value) =>
          value?.toLowerCase().includes(searchQuery)
        )
      )
    : books;

  if (searchQuery && visibleBooks.length === 0) {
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
      {visibleBooks.map((item) => (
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
            imageSrc={resolveCover?.(item.image) ?? getBookCover(item.image)}
            ribbon={isWithinLastDays(item.createdAt, 5) && 'New'}
            pageText={item.pageText}
            author={item.author}
          />
        </Box>
      ))}
    </Flex>
  );
};
