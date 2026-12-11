import { Router } from 'express';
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
booksRoutes.get('/quran-structure', getQuranStructureHandler);
booksRoutes.get('/surahs', getSurahHandler);
booksRoutes.get('/juz', getJuzHandler);
booksRoutes.get('/:source', getBookPageHandler);

export const legacySurahRoutes = Router().get('/', getSurahHandler);
export const legacyJuzRoutes = Router().get('/', getJuzHandler);
export default booksRoutes;
