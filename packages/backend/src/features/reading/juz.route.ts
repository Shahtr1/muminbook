import { Router } from 'express';
import { getJuzHandler } from './juz.controller.js';

const juzRoutes = Router();

// prefix juz
juzRoutes.get('/', getJuzHandler);

export default juzRoutes;
