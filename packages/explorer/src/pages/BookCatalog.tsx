import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { useSearchParams } from 'react-router-dom';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Book, useBooks } from '@muminbook/web/reading/catalog';
import { Box, Grid } from '@chakra-ui/react';
import { isWithinLastDays } from '@muminbook/core';
import { useEffect } from 'react';
import { getBookCover, preloadBookCovers } from './bookCovers';
import { LibraryScrollCue } from './LibraryScrollCue';
import { useExplorerOpenActions } from '../ExplorerRoutesProvider';

export const BookCatalog = ({
  resolveCover,
}: {
  resolveCover?: (filename: string) => string | undefined;
}) => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get('q') ?? '').trim().toLowerCase();
  const { books, isPending, isError } = useBooks();
  const { onOpenBook } = useExplorerOpenActions();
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
    <Box
      position="relative"
      w="full"
      maxW="1440px"
      mx="auto"
      px={{ base: 5, md: 8 }}
    >
      <Grid
        data-testid="explorer-list"
        gap={{ base: 6, md: 14 }}
        gridTemplateColumns="minmax(0, 1fr)"
        css={{
          '@media (min-width: 1440px)': {
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          },
        }}
        pt={{ base: 8, md: 12 }}
        pb={8}
        width="100%"
        alignContent="flex-start"
      >
        {visibleBooks.map((item) => (
          <Box
            key={item._id}
            w="100%"
            maxW="680px"
            mx="auto"
            pl={{ base: 0, lg: '100px' }}
            display="flex"
            justifyContent="center"
          >
            <Book
              data-testid="explorer-reading-book"
              coverColor={item.coverColor}
              captionTitle={item.label}
              uuid={item.uuid}
              onOpen={
                onOpenBook ? () => onOpenBook(item.uuid, item.label) : undefined
              }
              description={item.description}
              imageSrc={resolveCover?.(item.image) ?? getBookCover(item.image)}
              ribbon={isWithinLastDays(item.createdAt, 5) && 'New'}
              pageText={item.pageText}
              author={item.author}
            />
          </Box>
        ))}
      </Grid>
      <LibraryScrollCue itemCount={visibleBooks.length} />
    </Box>
  );
};
