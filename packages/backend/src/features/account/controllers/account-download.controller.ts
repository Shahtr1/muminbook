import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Response } from 'express';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { getDeactivatedAccount } from './account-lifecycle.controller.js';
import { getLifecycleAccount } from '../services/account-lifecycle.service.js';
import type { UserDocument } from '../models/user.model.js';
import {
  createAccountExport,
  type AccountExportSection,
} from '../services/account-export.service.js';

export function createAccountDownloadHandlers(
  sections: readonly AccountExportSection[]
) {
  const exportAccountData = createAccountExport(sections);

  async function sendExport(res: Response, user: UserDocument) {
    res
      .attachment('muminbook-data.json')
      .set('Cache-Control', 'private, no-store');
    await pipeline(Readable.from(exportAccountData(user)), res);
  }

  return {
    downloadAccount: catchErrors(async (req, res) => {
      await sendExport(res, await getLifecycleAccount(req.userId!, 'active'));
    }),
    downloadDeactivatedAccount: catchErrors(async (req, res) => {
      await sendExport(
        res,
        await getDeactivatedAccount(req.cookies.deactivatedAccount)
      );
    }),
  };
}
