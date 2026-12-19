import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import { IBN_KATHIR_SOURCE, type BookReadingStatus } from '@muminbook/core';
import BookModel from '../models/book.model.js';
import { getBookPage } from '../services/get-book-page.service.js';
import { bookPageSchema } from '../schemas/book-page.schema.js';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
} from '../models/quran-sync.model.js';

export const getBooksHandler = catchErrors(async (_req, res) => {
  const [books, synced, sahihState, tafsir] = await Promise.all([
    BookModel.find().sort({ order: 1 }).lean(),
    QuranSyncStateModel.exists({
      _id: QURAN_SYNC_STATE_ID,
      generation: { $exists: true },
    }),
    QuranSyncStateModel.findById(SAHIH_SYNC_STATE_ID)
      .select('generation translation')
      .lean(),
    QuranSyncStateModel.exists({
      _id: IBN_KATHIR_SYNC_STATE_ID,
      generation: { $exists: true },
    }),
  ]);
  const sahih = books.find(({ uuid }) => uuid === 'sahih');
  if (sahih && sahihState?.generation && sahihState.translation) {
    sahih.label = sahihState.translation.label;
    sahih.author = sahihState.translation.author;
  }
  return res.status(OK).json(
    books
      .filter((book) => book.uuid !== IBN_KATHIR_SOURCE || (synced && tafsir))
      .map((book) => {
        let readingStatus: BookReadingStatus = 'unsupported';
        if (book.uuid === 'indopak')
          readingStatus = synced ? 'ready' : 'unavailable';
        if (book.uuid === 'sahih') {
          readingStatus =
            synced && sahihState?.generation ? 'ready' : 'unavailable';
        }
        if (book.uuid === IBN_KATHIR_SOURCE) readingStatus = 'ready';
        return { ...book, readingStatus };
      })
  );
});

export const getBookPageHandler = catchErrors(async (req, res) => {
  const source = req.params.source as string;

  const query = bookPageSchema.parse(req.query);

  const result = await getBookPage(source, query);

  return res.status(OK).json(result);
});
