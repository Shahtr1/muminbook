import catchErrors from '@muminbook/server/utils/catchErrors';
import z from 'zod';
import {
  listFavouriteBooks,
  setFavouriteBook,
} from '../services/book-favourites.service.js';

const favouriteSchema = z.object({
  source: z.string().min(1).max(100),
  saved: z.boolean(),
});

export const listFavouriteBooksHandler = catchErrors(async (req, res) =>
  res.json(await listFavouriteBooks(req.userId!))
);

export const setFavouriteBookHandler = catchErrors(async (req, res) => {
  const { source, saved } = favouriteSchema.parse(req.body);
  return res.json(await setFavouriteBook(req.userId!, source, saved));
});
