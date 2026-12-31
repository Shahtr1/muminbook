import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import {
  IBN_KATHIR_SOURCE,
  isHadithCollection,
  type BookReadingStatus,
} from '@muminbook/core';
import { getHadithCatalog } from '@muminbook/suhuf-server';
import BookModel from '../models/book.model.js';
import { SyncedQuranTranslationModel } from '../models/synced-quran-translation.model.js';
import { SyncedTafsirModel } from '../models/synced-tafsir.model.js';
import { getBookPage } from '../services/get-book-page.service.js';
import { bookPageSchema } from '../schemas/book-page.schema.js';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
  SyncedQuranAyahModel,
} from '../models/quran-sync.model.js';

export const getBooksHandler = catchErrors(async (_req, res) => {
  const [books, synced, sahihState, tafsir, hadithLibrary] = await Promise.all([
    BookModel.find().sort({ order: 1 }).lean(),
    QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID)
      .select('generation')
      .lean(),
    QuranSyncStateModel.findById(SAHIH_SYNC_STATE_ID)
      .select('generation translation')
      .lean(),
    QuranSyncStateModel.findById(IBN_KATHIR_SYNC_STATE_ID)
      .select('generation')
      .lean(),
    getHadithCatalog(),
  ]);
  const quranReady = Boolean(synced?.generation);
  const [translationPreview, tafsirPreview, quranPreview] = await Promise.all([
    sahihState?.generation
      ? SyncedQuranTranslationModel.findOne({
          generation: { $eq: sahihState.generation },
          uuid: 262,
        })
          .select('text')
          .lean()
      : undefined,
    tafsir?.generation
      ? SyncedTafsirModel.findOne({
          generation: { $eq: tafsir.generation },
          uuid: { $lte: 262 },
          endUuid: { $gte: 262 },
        })
          .select('text')
          .lean()
      : undefined,
    synced?.generation
      ? SyncedQuranAyahModel.find({
          generation: { $eq: synced.generation },
          uuid: { $gte: 262, $lte: 281 },
        })
          .sort({ uuid: 1 })
          .select('ayah')
          .lean()
      : undefined,
  ]);
  const sahih = books.find(({ uuid }) => uuid === 'sahih');
  if (sahih && sahihState?.generation && sahihState.translation) {
    sahih.label = sahihState.translation.label;
    sahih.author = sahihState.translation.author;
  }
  return res.status(OK).json(
    books
      .filter(
        (book) =>
          book.uuid !== IBN_KATHIR_SOURCE || (quranReady && tafsir?.generation)
      )
      .map((book) => {
        let readingStatus: BookReadingStatus = 'unsupported';
        if (book.uuid === 'indopak')
          readingStatus = quranReady ? 'ready' : 'unavailable';
        if (book.uuid === 'sahih') {
          readingStatus =
            quranReady && sahihState?.generation ? 'ready' : 'unavailable';
        }
        if (book.uuid === IBN_KATHIR_SOURCE) readingStatus = 'ready';
        if (isHadithCollection(book.uuid))
          readingStatus = hadithLibrary?.collections.includes(book.uuid)
            ? 'ready'
            : 'unavailable';
        const pageText =
          book.uuid === 'sahih'
            ? (translationPreview?.text ?? '')
            : book.uuid === IBN_KATHIR_SOURCE
              ? (tafsirPreview?.text ?? '')
              : book.uuid === 'indopak' && quranPreview?.length
                ? quranPreview.map(({ ayah }) => ayah).join(' ')
                : isHadithCollection(book.uuid)
                  ? (hadithLibrary?.previews?.[book.uuid] ?? book.pageText)
                  : book.pageText;
        return { ...book, pageText, readingStatus };
      })
  );
});

export const getBookPageHandler = catchErrors(async (req, res) => {
  const source = req.params.source as string;

  const query = bookPageSchema.parse(req.query);

  const result = await getBookPage(source, query);

  return res.status(OK).json(result);
});
