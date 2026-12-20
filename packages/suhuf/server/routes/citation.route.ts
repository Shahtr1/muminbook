import { Router } from 'express';
import {
  createPassageCitationHandler,
  type CitationProviders,
} from '../controllers/citation.controller.js';

export function createCitationRouter(providers: CitationProviders) {
  const router = Router();
  router.get('/', createPassageCitationHandler(providers));
  return router;
}
