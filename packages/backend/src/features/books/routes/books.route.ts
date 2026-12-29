import { Router } from 'express';
import { getQuranDashboardHandler } from '../controllers/quran-dashboard.controller.js';
import {
  listFavouriteBooksHandler,
  setFavouriteBookHandler,
} from '../controllers/book-favourites.controller.js';
import {
  getChapterAudioFilesHandler,
  getChapterRecitationHandler,
  getRecitationCatalogHandler,
} from '../controllers/chapter-recitation.controller.js';
import {
  getBooksHandler,
  getBookPageHandler,
} from '../controllers/books.controller.js';
import {
  getJuzHandler,
  getQuranStructureHandler,
  getSurahHandler,
} from '../controllers/quran-divisions.controller.js';

const booksRoutes = Router();

booksRoutes.get('/', getBooksHandler);
booksRoutes.get('/favourites', listFavouriteBooksHandler);
booksRoutes.patch('/favourites', setFavouriteBookHandler);
booksRoutes.get('/quran-structure', getQuranStructureHandler);
booksRoutes.get('/quran-dashboard', getQuranDashboardHandler);
booksRoutes.get('/surahs', getSurahHandler);
booksRoutes.get('/juz', getJuzHandler);
booksRoutes.get('/quran-recitations', getRecitationCatalogHandler);
booksRoutes.get(
  '/quran-recitations/:recordingSetId',
  getChapterAudioFilesHandler
);
booksRoutes.get(
  '/quran-recitations/:recordingSetId/:surah',
  getChapterRecitationHandler
);
booksRoutes.get('/:source', getBookPageHandler);

export default booksRoutes;
