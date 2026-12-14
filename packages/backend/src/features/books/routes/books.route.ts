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

export default booksRoutes;
