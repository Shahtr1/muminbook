import { IBN_KATHIR_SOURCE, QURAN_AYAH_COUNT } from '@muminbook/core';
import {
  CONFLICT,
  SERVICE_UNAVAILABLE,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import z from 'zod';
import { getBookPage } from '../services/get-book-page.service.js';
import { getOfflineBookRevision } from '../services/offline-book.service.js';

const sourceSchema = z.enum(['indopak', 'sahih', IBN_KATHIR_SOURCE]);
const pageSchema = z.object({
  revision: z.string().min(1).max(200),
  afterUuid: z.coerce
    .number()
    .int()
    .min(0)
    .max(QURAN_AYAH_COUNT - 1),
});

export const getOfflineBookRevisionHandler = catchErrors(async (req, res) => {
  const state = await getOfflineBookRevision(
    sourceSchema.parse(req.params.source)
  );
  appAssert(state, SERVICE_UNAVAILABLE, 'This edition is unavailable');
  return res.json(state);
});

export const getOfflineBookPageHandler = catchErrors(async (req, res) => {
  const source = sourceSchema.parse(req.params.source);
  const { revision, afterUuid } = pageSchema.parse(req.query);
  const requireRevision = async () => {
    const state = await getOfflineBookRevision(source);
    appAssert(
      state?.revision === revision,
      CONFLICT,
      'The book edition changed'
    );
  };
  await requireRevision();
  const page = await getBookPage(source, {
    limit: 100,
    context: 'true',
    afterUuid,
  });
  await requireRevision();
  return res.json(page);
});
