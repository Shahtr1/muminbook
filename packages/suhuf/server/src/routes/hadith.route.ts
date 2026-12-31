import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { interactiveRateLimitOptions } from '@muminbook/server/interactiveRateLimit';
import { z } from 'zod';
import { hadithSortOrders, isHadithCollection } from '@muminbook/core';
import {
  NOT_FOUND,
  OK,
  SERVICE_UNAVAILABLE,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  getHadith,
  getHadithLibraryState,
  listHadiths,
} from '../services/hadith-library.service.js';

const sourceSchema = z
  .string()
  .refine((value) => value === 'all' || isHadithCollection(value));
const gradeSchema = z.enum(['sahih', 'hasan', 'daif', 'other']);
const querySchema = z
  .object({
    search: z.string().trim().max(120).optional(),
    topic: z.coerce.number().int().positive().optional(),
    grade: gradeSchema.optional(),
    order: z.enum(hadithSortOrders).optional(),
    after: z.coerce.number().int().positive().optional(),
    afterGrade: gradeSchema.optional(),
    includeSourceEntries: z
      .literal('true')
      .transform(() => true)
      .optional(),
    afterRef: z
      .string()
      .regex(/^(?:[0-9]{1,15}[a-z]?|none)$/u)
      .optional(),
    limit: z.coerce.number().int().min(1).max(40).default(20),
  })
  .refine(
    (query) =>
      !query.order ||
      Boolean(query.after) ===
        Boolean(
          query.order === 'number' || query.order === 'number-desc'
            ? query.afterRef
            : query.afterGrade
        )
  );

export function createHadithRouter() {
  const router = Router();
  router.use(rateLimit(interactiveRateLimitOptions));
  router.get(
    '/topics',
    catchErrors(async (_req, res) => {
      const state = await getHadithLibraryState();
      appAssert(state, SERVICE_UNAVAILABLE, 'Hadith library is unavailable');
      return res.status(OK).json(state.topics);
    })
  );
  router.get(
    '/:source',
    catchErrors(async (req, res) => {
      const source = sourceSchema.parse(req.params.source);
      const query = querySchema.parse(req.query);
      return res
        .status(OK)
        .json(
          await listHadiths(
            isHadithCollection(source) ? source : undefined,
            query
          )
        );
    })
  );
  router.get(
    '/:source/:id',
    catchErrors(async (req, res) => {
      const source = sourceSchema.parse(req.params.source);
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const entry = await getHadith(
        isHadithCollection(source) ? source : undefined,
        id,
        true
      );
      appAssert(entry, NOT_FOUND, 'Hadith is unavailable');
      return res.status(OK).json(entry);
    })
  );
  return router;
}
