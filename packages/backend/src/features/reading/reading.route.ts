import { Router } from 'express';
import {
  getAllReadingsHandler,
  getReadingHandler,
  getQuranStructureHandler,
} from './reading.controller.js';

const readingRoutes = Router();

// prefix readings
readingRoutes.get('/', getAllReadingsHandler);
readingRoutes.get('/quran-structure', getQuranStructureHandler);
readingRoutes.get('/:source', getReadingHandler);

export default readingRoutes;
