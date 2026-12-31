import { createNameSearch, isWithinLastDays } from '@muminbook/core';
import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { useSearchParams } from 'react-router-dom';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Book, useBooks } from '@muminbook/web/reading/catalog';
import { Box, Grid } from '@chakra-ui/react';
import { useEffect } from 'react';
import { getBookCover, preloadBookCovers } from './bookCovers';
import { LibraryScrollCue } from './LibraryScrollCue';
import { useExplorerOpenActions } from '../routing/ExplorerRoutesProvider';
import { useBookFavourites } from '../hooks/useBookFavourites';
import { ResponsiveActionBar } from '@muminbook/web/ui/ResponsiveActionBar';
import { FavouriteStar } from '../components/icons/FavouriteStar';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';

export const BookCatalog = ({
  resolveCover,
}: {
  resolveCover?: (filename: string) => string | undefined;
}) => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q')?.trim() ?? '';
  const filter = searchParams.get('filter');
  const { books, isPending, isError } = useBooks();
  const { onOpenBook, accountId, bookDownloads } = useExplorerOpenActions();
  const favourites = useBookFavourites();
  const downloads = filter === 'downloads' && bookDownloads;
  useEffect(() => {
    if (!resolveCover) preloadBookCovers();
  }, [resolveCover]);
  if (
    !downloads &&
    (isPending ||
      (filter === 'favourites' && accountId && favourites.isPending))
  )
    return <Loader data-testid="explorer-loading" />;
  if (
    !downloads &&
    (isError || (filter === 'favourites' && favourites.isError))
  )
    return <SomethingWentWrong data-testid="explorer-error" />;

  const items: (Pick<
    BookCatalogEntry,
    '_id' | 'uuid' | 'label' | 'author' | 'description'
  > &
    Partial<BookCatalogEntry>)[] = downloads
    ? downloads.books.map(
        ({ source, label }) =>
          books.find(({ uuid }) => uuid === source) ?? {
            _id: source,
            uuid: source,
            label,
            author: '',
            description: '',
          }
      )
    : filter === 'favourites'
      ? books.filter(({ uuid }) => favourites.data?.includes(uuid))
      : books;

  const visibleBooks = searchQuery
    ? createNameSearch(searchQuery).filter(
        items,
        ({ label, author, description }) => [label, author, description]
      )
    : items;

  if (visibleBooks.length === 0 && (searchQuery || filter)) {
    return (
      <NoMatchingResults
        description={
          searchQuery
            ? 'Try another book title or author.'
            : downloads
              ? 'No books are saved on this device.'
              : 'No favourite books yet.'
        }
      />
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
        {visibleBooks.map((item) => {
          const saved = Boolean(favourites.data?.includes(item.uuid));
          const downloadActions = bookDownloads?.actions(item) ?? [];
          const buttonSize = 32;
          const gap = 2;
          const slots = Math.min(3, 1 + downloadActions.length);
          return (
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
                  onOpenBook
                    ? () => onOpenBook(item.uuid, item.label)
                    : undefined
                }
                description={item.description}
                imageSrc={
                  item.image
                    ? (resolveCover?.(item.image) ?? getBookCover(item.image))
                    : undefined
                }
                ribbon={
                  Boolean(
                    item.createdAt && isWithinLastDays(item.createdAt, 5)
                  ) && 'New'
                }
                pageText={item.pageText}
                author={item.author}
                actions={
                  accountId
                    ? {
                        width: slots * buttonSize + (slots - 1) * gap,
                        content: (
                          <ResponsiveActionBar
                            label={`Actions for ${item.label}`}
                            overflowLabel={`More actions for ${item.label}`}
                            maxVisible={2}
                            buttonSize={buttonSize}
                            gap={gap}
                            appearance={{
                              iconButton: {
                                css: { '& > svg': { boxSize: '17px' } },
                              },
                            }}
                            actions={[
                              {
                                id: 'favourite',
                                label: saved ? 'Remove favourite' : 'Favourite',
                                icon: <FavouriteStar filled={saved} />,
                                pressed: saved,
                                showPressedIndicator: false,
                                disabled:
                                  favourites.changing || !favourites.isSuccess,
                                onSelect: () =>
                                  favourites.change({
                                    source: item.uuid,
                                    saved: !saved,
                                  }),
                              },
                              ...downloadActions,
                            ]}
                          />
                        ),
                      }
                    : undefined
                }
              />
            </Box>
          );
        })}
      </Grid>
      <LibraryScrollCue itemCount={visibleBooks.length} />
    </Box>
  );
};
