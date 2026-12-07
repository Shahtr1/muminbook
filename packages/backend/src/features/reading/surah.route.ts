import { Router } from 'express';
import { getSurahHandler } from './surah.controller.js';

const surahRoutes = Router();

// prefix surahs
surahRoutes.get('/', getSurahHandler);

export default surahRoutes;
