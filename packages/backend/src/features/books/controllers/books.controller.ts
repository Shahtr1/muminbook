import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import BookModel from '../models/book.model.js';
import { getBookPage } from '../services/get-book-page.service.js';
import { bookPageSchema } from '../schemas/book-page.schema.js';

export const getBooksHandler = catchErrors(async (_req, res) => {
  const books = await BookModel.find().sort({ order: 1 });
  return res.status(OK).json(books);
});

export const getBookPageHandler = catchErrors(async (req, res) => {
  const source = req.params.source as string;

  const query = bookPageSchema.parse(req.query);

  const result = await getBookPage(source, query);

  return res.status(OK).json(result);
});
