import { Box, Heading, Link } from '@chakra-ui/react';
import { useBookFavourites, useExplorerOpenActions } from '@muminbook/explorer';
import { useBooks } from '@muminbook/web/reading/catalog';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { DashboardTile } from './DashboardTile';
import { FavouriteBookshelf } from './FavouriteBookshelf';

export function DashboardFavourites() {
  const favourites = useBookFavourites();
  const { onOpenBook } = useExplorerOpenActions();
  const catalog = useBooks();
  const booksById = new Map(catalog.books.map((book) => [book.uuid, book]));
  const books = (favourites.data ?? []).flatMap((id) => {
    const book = booksById.get(id);
    return book ? [book] : [];
  });
  const failed = favourites.isError || catalog.isError;

  return (
    <FavouriteBooksCard>
      {failed ? (
        <SomethingWentWrong
          transparent
          retryTarget="page"
          onRetry={() => {
            if (favourites.isError) void favourites.refetch();
            if (catalog.isError) void catalog.refetch();
          }}
        />
      ) : favourites.isPending || catalog.isPending ? (
        <Loader role="status" aria-label="Loading favourite books" />
      ) : books.length ? (
        <FavouriteBookshelf books={books} onOpen={onOpenBook} />
      ) : (
        <Box placeSelf="center" textAlign="center">
          <p>No favourite books yet.</p>
          <Link asChild textDecoration="underline">
            <RouterLink to="/library">Browse the Library</RouterLink>
          </Link>
        </Box>
      )}
    </FavouriteBooksCard>
  );
}

export function FavouriteBooksCard({ children }: { children: ReactNode }) {
  return (
    <DashboardTile tone="olive">
      <Heading as="h2" className="dashboard-card-title dashboard-shelf-title">
        Favourite Books
      </Heading>
      <Box
        flex="1"
        minH="0"
        minW="0"
        display="grid"
        gridTemplateRows="minmax(0, 1fr)"
      >
        {children}
      </Box>
    </DashboardTile>
  );
}
