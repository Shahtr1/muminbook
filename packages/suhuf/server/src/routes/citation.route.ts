import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { interactiveRateLimitOptions } from '@muminbook/server/interactiveRateLimit';
import {
  createPassageCitationHandler,
  type CitationProviders,
} from '../controllers/citation.controller.js';

export function createCitationRouter(providers: CitationProviders) {
  const router = Router();
  router.get(
    '/',
    rateLimit(interactiveRateLimitOptions),
    createPassageCitationHandler(providers)
  );
  return router;
}
